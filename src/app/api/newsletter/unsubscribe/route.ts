import { NextResponse } from "next/server";
import { execute, queryOne } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireSameOrigin } from "@/lib/admin";

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!rateLimit(`unsub:${ip}`, 5, 60000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { email } = (body || {}) as Record<string, string>;
  if (!email || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  const subscriber = await queryOne<{ id: number; is_active: number }>(
    "SELECT id, is_active FROM newsletter_subscribers WHERE email = ?",
    [email.trim().toLowerCase()]
  );

  if (!subscriber) {
    return NextResponse.json({ error: "Email not found" }, { status: 404 });
  }

  if (!subscriber.is_active) {
    return NextResponse.json({ success: true, message: "Already unsubscribed" });
  }

  await execute(
    "UPDATE newsletter_subscribers SET is_active = 0, unsubscribed_at = NOW() WHERE id = ?",
    [subscriber.id]
  );

  return NextResponse.json({ success: true, message: "Unsubscribed successfully" });
}
