import { NextResponse } from "next/server";
import { newsletterSchema } from "@/lib/validation";
import { insert, queryOne } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireSameOrigin } from "@/lib/admin";
import { getClientIp } from "@/lib/client-ip";

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip = getClientIp(request);

  if (!rateLimit(`newsletter:${ip}`, 10, 60000)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  let body: Record<string, unknown>;
  try {
    const form = await request.formData();
    body = Object.fromEntries(form.entries());
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existing = await queryOne<{ id: number }>(
      "SELECT id FROM newsletter_subscribers WHERE email = ?",
      [email]
    );
    if (existing) {
      return NextResponse.json({ success: true, alreadySubscribed: true });
    }
    await insert("INSERT INTO newsletter_subscribers (email) VALUES (?)", [email]);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not subscribe. Please try again." }, { status: 500 });
  }
}
