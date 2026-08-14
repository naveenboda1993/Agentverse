import { NextResponse } from "next/server";
import { faqSchema } from "@/lib/validation";
import { query, execute, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const faqs = await query<Record<string, unknown>>(
    "SELECT * FROM faqs ORDER BY order_index ASC, id ASC"
  );
  return NextResponse.json({ faqs });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = faqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const id = await insert(
    `INSERT INTO faqs (question, answer, category, order_index, is_published)
     VALUES (?, ?, ?, ?, ?)`,
    [
      data.question,
      data.answer,
      data.category || "General",
      data.order_index || 0,
      data.is_published ?? 1,
    ]
  );
  await logAudit(auth.userId, "faq.create", "faq", id, null, { question: data.question }, request);
  return NextResponse.json({ success: true, id });
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = faqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  await execute(
    `UPDATE faqs SET question = ?, answer = ?, category = ?, order_index = ?, is_published = ? WHERE id = ?`,
    [
      data.question,
      data.answer,
      data.category || "General",
      data.order_index || 0,
      data.is_published ?? 1,
      id,
    ]
  );
  await logAudit(auth.userId, "faq.update", "faq", id, null, { question: data.question }, request);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await execute("DELETE FROM faqs WHERE id = ?", [id]);
  await logAudit(auth.userId, "faq.delete", "faq", id, null, null, request);
  return NextResponse.json({ success: true });
}
