"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { ChatMessage, TypingIndicator, type ChatMessageType } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { QuickReplies } from "./QuickReplies";
import { LeadCapture } from "./LeadCapture";

const STORAGE_KEY = "av_chat_messages";
const LEAD_KEY = "av_chat_lead_captured";
const WEBHOOK_URL = process.env.NEXT_PUBLIC_N8N_CHAT_WEBHOOK_URL || "";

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

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [loading, setLoading] = useState(false);
  const [showLead, setShowLead] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);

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
  }, []);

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
    if (!text.trim() || loading) return;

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

    if (!WEBHOOK_URL) {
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

      const res = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history, systemPrompt: SYSTEM_PROMPT }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const data = await res.json();
      const reply =
        data.output || data.reply || data.text || data.message || "Sorry, I could not understand that.";

      addMessage({ role: "assistant", content: reply, timestamp: Date.now() });
    } catch {
      addMessage({
        role: "assistant",
        content: "Sorry, something went wrong. Please try again later.",
        timestamp: Date.now(),
      });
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
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-400" />
                  Online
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
          <ChatInput onSend={send} disabled={loading} />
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

        {/* Pulse ring on first load */}
        {!open && !initialized.current && (
          <span className="absolute inset-0 animate-ping rounded-full bg-deep opacity-30" />
        )}
      </button>
    </div>
  );
}
