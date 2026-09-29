import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { requireSameOrigin } from "@/lib/admin";
import { HEALTH_CHECK_MESSAGE, isChatConfigured, isChatOnline, sendChatMessage } from "@/lib/chat";

export const dynamic = "force-dynamic";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      })
    )
    .max(50)
    .default([]),
  sessionId: z.string().trim().max(64).regex(/^[A-Za-z0-9_-]*$/).optional(),
});

/** Widget status: is the chatbot configured and reachable? */
export async function GET() {
  const configured = isChatConfigured();
  const online = configured ? await isChatOnline() : false;
  return NextResponse.json({ configured, online }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip = getClientIp(request);
  // 20 messages/minute and 200/day per visitor protects the LLM quota.
  if (!rateLimit(`chat:${ip}`, 20, 60_000) || !rateLimit(`chat-day:${ip}`, 200, 86_400_000)) {
    return NextResponse.json(
      { error: "You're sending messages too quickly. Please wait a moment." },
      { status: 429 }
    );
  }

  if (!isChatConfigured()) {
    return NextResponse.json({ error: "The chatbot is not configured yet." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const parsed = chatSchema.safeParse(body);
  if (!parsed.success || parsed.data.message === HEALTH_CHECK_MESSAGE) {
    return NextResponse.json({ error: "Invalid message" }, { status: 400 });
  }

  // Only the most recent turns are forwarded; the system prompt is added server-side.
  const history = parsed.data.history.slice(-20);
  try {
    const reply = await sendChatMessage(parsed.data.message, history, parsed.data.sessionId);
    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json(
      { error: "The assistant is unavailable right now. Please try again later." },
      { status: 502 }
    );
  }
}
