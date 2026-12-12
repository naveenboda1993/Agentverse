"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { ChatMessage, TypingIndicator, type ChatMessageType } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { QuickReplies } from "./QuickReplies";
import { LeadCapture } from "./LeadCapture";
import { WhatsAppIcon } from "@/components/chat/WhatsAppIcon";
import { whatsappLink } from "@/lib/whatsapp";

const STORAGE_KEY = "av_chat_messages";
const LEAD_KEY = "av_chat_lead_captured";
const STATUS_KEY = "av_chat_status";
const SESSION_KEY = "av_chat_session";

// The widget only talks to our own server. /api/chat holds the n8n webhook
// URL(s) and the system prompt, so visitors cannot see or change them.
const CHAT_ENDPOINT = "/api/chat";

const WELCOME: ChatMessageType = {
  role: "assistant",
  content:
    "Hi! I'm AgentVerse's AI assistant. I can help you learn about our AI solutions, services, and how we can help your business. How can I help you today?",
  timestamp: Date.now(),
};

function loadMessages(): ChatMessageType[] {
  if (typeof window === "undefined") return [WELCOME];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as ChatMessageType[]) : [];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    /* ignore */
  }
  saveMessages([WELCOME]);
  return [WELCOME];
}

function saveMessages(msgs: ChatMessageType[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs.slice(-50)));
  } catch {
    /* quota exceeded */
  }
}

function readFlag(storage: "local" | "session", key: string): string | null {
  try {
    return (storage === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStatus(ok: boolean) {
  try {
    sessionStorage.setItem(STATUS_KEY, ok ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** Stable anonymous id so the n8n memory node can keep per-visitor context. */
function sessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, "");
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

async function checkStatus(): Promise<boolean> {
  try {
    const res = await fetch(CHAT_ENDPOINT, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!res.ok) return false;
    const data = (await res.json()) as { online?: boolean };
    return !!data.online;
  } catch {
    return false;
  }
}

export function ChatWidget({ whatsapp }: { whatsapp?: string } = {}) {
  const [open, setOpen] = useState(false);
  // The widget is client-only (ssr: false), so storage can be read in the
  // initializers instead of a mount effect.
  const [messages, setMessages] = useState<ChatMessageType[]>(loadMessages);
  const [loading, setLoading] = useState(false);
  const [showLead, setShowLead] = useState(() => !!readFlag("local", LEAD_KEY));
  const [online, setOnline] = useState<boolean | null>(() => {
    const cached = readFlag("session", STATUS_KEY);
    return cached === null ? null : cached === "1";
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const checking = useRef(false);

  // Health check on open
  useEffect(() => {
    if (!open || checking.current) return;
    checking.current = true;
    (async () => {
      const ok = await checkStatus();
      setOnline(ok);
      writeStatus(ok);
      checking.current = false;
    })();
  }, [open]);

  // Re-check every 60s while open
  useEffect(() => {
    if (!open) return;
    const id = setInterval(async () => {
      const ok = await checkStatus();
      setOnline(ok);
      writeStatus(ok);
    }, 60000);
    return () => clearInterval(id);
  }, [open]);

  // Auto-scroll
  useEffect(() => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  const addMessage = useCallback((msg: ChatMessageType) => {
    setMessages((prev) => {
      const next = [...prev, msg];
      saveMessages(next);
      return next;
    });
  }, []);

  async function send(text: string) {
    if (!text.trim() || loading || online === false) return;

    const userMsg: ChatMessageType = {
      role: "user",
      content: text,
      timestamp: Date.now(),
    };
    addMessage(userMsg);

    const userCount = messages.filter((m) => m.role === "user").length;
    if (userCount >= 2 && !showLead) {
      setShowLead(true);
    }

    setLoading(true);
    try {
      const history = messages
        .filter((m) => m.content !== WELCOME.content)
        .slice(-20)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, sessionId: sessionId() || undefined }),
        signal: AbortSignal.timeout(45000),
      });
      const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };

      if (res.status === 429) {
        // Rate limited: tell the visitor, but the bot is still online.
        addMessage({ role: "assistant", content: data.error || "Please slow down a little.", timestamp: Date.now() });
      } else if (!res.ok || !data.reply) {
        throw new Error(data.error || `HTTP ${res.status}`);
      } else {
        addMessage({ role: "assistant", content: data.reply, timestamp: Date.now() });
        setOnline(true);
        writeStatus(true);
      }
    } catch {
      addMessage({
        role: "assistant",
        content: "Sorry, something went wrong. Please try again later.",
        timestamp: Date.now(),
      });
      setOnline(false);
      writeStatus(false);
    }
    setLoading(false);
  }

  function dismissLead() {
    setShowLead(false);
    try {
      localStorage.setItem(LEAD_KEY, "1");
    } catch {
      /* ignore */
    }
  }

  const userMsgCount = messages.filter((m) => m.role === "user").length;
  const statusDot = online === false ? "bg-red-400" : online === true ? "bg-green-400" : "bg-yellow-400";
  const statusLabel = online === false ? "Offline" : online === true ? "Online" : "Checking…";

  return (
    <div className="fixed bottom-5 right-5 z-50 font-sans">
      {open && (
        <div className="mb-3 flex w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-line bg-mist shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-deep px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white">
                AV
              </div>
              <div>
                <p className="text-sm font-semibold text-white">AgentVerse AI</p>
                <p className="flex items-center gap-1.5 text-[11px] text-white/70">
                  <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusDot}`} />
                  {statusLabel}
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Close chat"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Offline banner */}
          {online === false && (
            <div className="border-b border-red-200 bg-red-50 px-5 py-2.5 text-center text-xs text-red-700">
              We are currently offline.
              {whatsapp ? (
                <a
                  href={whatsappLink(whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 font-semibold underline hover:text-red-900"
                >
                  Chat with us on WhatsApp
                </a>
              ) : (
                <Link href="/contact" className="ml-1 font-semibold underline hover:text-red-900">
                  Contact us
                </Link>
              )}
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" style={{ maxHeight: 340 }}>
            {messages.map((m, i) => (
              <ChatMessage key={`${m.timestamp}-${i}`} {...m} />
            ))}
            {loading && <TypingIndicator />}
          </div>

          {/* Quick replies — only before first user message */}
          {userMsgCount === 0 && <QuickReplies onSend={send} />}

          {/* Lead capture — after 3 messages */}
          {showLead && userMsgCount >= 3 && <LeadCapture onDismiss={dismissLead} />}

          {/* Input */}
          <ChatInput
            onSend={send}
            disabled={loading || online === false}
            placeholder={
              online === false
                ? "Chat is currently offline…"
                : "Type your message…"
            }
          />

          {/* WhatsApp option (number from Admin → Settings) */}
          {whatsapp && (
            <a
              href={whatsappLink(whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 border-t border-line bg-white px-4 py-2.5 text-xs font-medium text-ink/70 transition-colors hover:text-[#128C7E]"
            >
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
              Prefer WhatsApp? Chat with us on WhatsApp
            </a>
          )}
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-deep text-white shadow-lg transition-all hover:scale-105 hover:shadow-xl"
        aria-label={open ? "Close chat" : "Open chat"}
      >
        {open ? (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
          </svg>
        )}

        {/* Online/offline dot on button */}
        <span
          className={`absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ${
            online === false ? "bg-red-400" : online === true ? "bg-green-400" : "bg-yellow-400"
          }`}
        />
      </button>
    </div>
  );
}
