import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation";
import { insert } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { requireSameOrigin } from "@/lib/admin";

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (!rateLimit(`contact:${ip}`, 10, 60000)) {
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

  const parsed = contactSchema.safeParse({ ...body, consent: body.consent === "on" });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0])] = issue.message;
    }
    return NextResponse.json({ error: "Validation failed", fieldErrors }, { status: 400 });
  }

  const data = parsed.data;

  try {
    await insert(
      `INSERT INTO contact_submissions
       (name, email, phone, company, service, message, budget, timeline, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.name,
        data.email,
        data.phone || null,
        data.company || null,
        data.service || null,
        data.message,
        data.budget || null,
        data.timeline || null,
        ip,
        request.headers.get("user-agent")?.slice(0, 255) || null,
      ]
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Could not save your message. Please try again." },
      { status: 500 }
    );
  }
}
