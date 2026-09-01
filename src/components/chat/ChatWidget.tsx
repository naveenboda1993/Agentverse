"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ChatMessage, TypingIndicator, type ChatMessageType } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { QuickReplies } from "./QuickReplies";
import { LeadCapture } from "./LeadCapture";

const STORAGE_KEY = "av_chat_messages";
const LEAD_KEY = "av_chat_lead_captured";
const STATUS_KEY = "av_chat_status";
const ACTIVE_URL_KEY = "av_chat_active_url";
const WEBHOOK_URL = process.env.NEXT_PUBLIC_N8N_CHAT_WEBHOOK_URL || "";

// Support a single URL or a comma-separated list of URLs (failover).
function parseWebhookUrls(): string[] {
  return WEBHOOK_URL.split(",")
    .map((u) => u.trim())
    .filter(Boolean);
}

const WEBHOOK_URLS = parseWebhookUrls();

const SYSTEM_PROMPT =
  process.env.NEXT_PUBLIC_N8N_CHAT_SYSTEM_PROMPT ||
  `You are AgentVerse Technologies' AI assistant. You help website visitors learn about our company and services.

About AgentVerse:
- We build AI Agents, AI Assistants, Generative AI solutions, Business Automation, AI Integration, and custom Software Development
- We serve industries: Healthcare, Finance, Retail, Education, Manufacturing, Startups
- Website: https://agentverseai.in
- Contact: https://agentverseai.in/contact

Your role:
- Answer questions about AgentVerse's services, industries, and capabilities
- Help visitors understand how AI can solve their business problems
- Recommend relevant services based on their needs
- Be concise, professional, and friendly
- If someone wants to discuss a project or schedule a call, direct them to https://agentverseai.in/contact
- Never generate generic example prompts like "Why is the sky blue?" — you are a business assistant, not a general-purpose AI
- If you don't know something specific about AgentVerse, say so honestly and suggest they contact us

Keep responses under 150 words unless the user asks for detail.`;

const WELCOME: ChatMessageType = {
  role: "assistant",
  content:
    "Hi! I'm AgentVerse's AI assistant. I can help you learn about our AI solutions, services, and how we can help your business. How can I help you today?",
  timestamp: Date.now(),
};

function loadMessages(): ChatMessageType[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatMessageType[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [];
    return parsed;
  } catch {
    return [];
  }
}

function saveMessages(msgs: ChatMessageType[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs.slice(-50)));
  } catch {
    /* quota exceeded */
  }
}

function loadActiveUrl(): string {
  if (typeof window === "undefined") return WEBHOOK_URLS[0] || "";
  try {
    const cached = sessionStorage.getItem(ACTIVE_URL_KEY);
    if (cached && WEBHOOK_URLS.includes(cached)) return cached;
  } catch {
    /* ignore */
  }
  return WEBHOOK_URLS[0] || "";
}

function saveActiveUrl(url: string) {
  try {
    sessionStorage.setItem(ACTIVE_URL_KEY, url);
  } catch {
    /* ignore */
  }
}

async function probeUrl(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "__health_check__",
        history: [],
        systemPrompt: SYSTEM_PROMPT,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Probe every configured webhook URL and return the first one that
 * responds. If none respond, return the previously active URL as a
 * fallback (or "" when none configured). Returns [url, isOnline].
 */
async function pickOnlineUrl(): Promise<[string, boolean]> {
  if (WEBHOOK_URLS.length === 0) return ["", false];

  const cached = loadActiveUrl();
  if (cached && (await probeUrl(cached))) {
    return [cached, true];
  }

  for (const url of WEBHOOK_URLS) {
    if (url === cached) continue;
    if (await probeUrl(url)) {
      saveActiveUrl(url);
      return [url, true];
    }
  }

  return [cached || WEBHOOK_URLS[0], false];
}

async function postToN8n(url: string, payload: Record<string, unknown>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function checkN8nStatus(): Promise<boolean> {
  const [, online] = await pickOnlineUrl();
  return online;
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [loading, setLoading] = useState(false);
  const [showLead, setShowLead] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const checking = useRef(false);

  // Load messages on mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const stored = loadMessages();
    if (stored.length > 0) {
      setMessages(stored);
    } else {
      setMessages([WELCOME]);
      saveMessages([WELCOME]);
    }
    if (localStorage.getItem(LEAD_KEY)) setShowLead(true);
    // Restore last known status from cache
    try {
      const cached = sessionStorage.getItem(STATUS_KEY);
      if (cached !== null) setOnline(cached === "1");
    } catch {
      /* ignore */
    }
  }, []);

  // Health check on open
  useEffect(() => {
    if (!open || checking.current) return;
    checking.current = true;
    (async () => {
      const ok = await checkN8nStatus();
      setOnline(ok);
      try {
        sessionStorage.setItem(STATUS_KEY, ok ? "1" : "0");
      } catch {
        /* ignore */
      }
      checking.current = false;
    })();
  }, [open]);

  // Re-check every 60s while open
  useEffect(() => {
    if (!open) return;
    const id = setInterval(async () => {
      const ok = await checkN8nStatus();
      setOnline(ok);
      try {
        sessionStorage.setItem(STATUS_KEY, ok ? "1" : "0");
      } catch {
        /* ignore */
      }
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

    if (WEBHOOK_URLS.length === 0) {
      addMessage({
        role: "assistant",
        content:
          "The chatbot is not configured yet. Please set the NEXT_PUBLIC_N8N_CHAT_WEBHOOK_URL environment variable.",
        timestamp: Date.now(),
      });
      return;
    }

    setLoading(true);
    try {
      const history = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const body = { message: text, history, systemPrompt: SYSTEM_PROMPT };

      // Build a candidate list: cached/active URL first, then every
      // configured URL (deduped), so we fail over across servers.
      const cached = loadActiveUrl();
      const candidates = Array.from(new Set([cached, ...WEBHOOK_URLS].filter(Boolean)));

      let data: Record<string, unknown> | null = null;
      for (const candidate of candidates) {
        try {
          data = await postToN8n(candidate, body);
          saveActiveUrl(candidate);
          break;
        } catch {
          // try next URL
        }
      }
      if (!data) throw new Error("All webhook URLs failed");

      const reply =
        String(data.output || data.reply || data.text || data.message || "") ||
        "Sorry, I could not understand that.";

      addMessage({ role: "assistant", content: reply, timestamp: Date.now() });
      setOnline(true);
      try {
        sessionStorage.setItem(STATUS_KEY, "1");
      } catch {
        /* ignore */
      }
    } catch {
      addMessage({
        role: "assistant",
        content: "Sorry, something went wrong. Please try again later.",
        timestamp: Date.now(),
      });
      setOnline(false);
      try {
        sessionStorage.setItem(STATUS_KEY, "0");
      } catch {
        /* ignore */
      }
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
              <a href="/contact" className="ml-1 font-semibold underline hover:text-red-900">
                Contact us
              </a>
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
