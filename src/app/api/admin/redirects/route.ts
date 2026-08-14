import { NextResponse } from "next/server";
import { redirectSchema } from "@/lib/validation";
import { query, queryOne, execute, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const redirects = await query<Record<string, unknown>>(
    "SELECT * FROM redirects ORDER BY id DESC LIMIT 500"
  );
  return NextResponse.json({ redirects });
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

  const parsed = redirectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const existing = await queryOne("SELECT id FROM redirects WHERE source = ?", [data.source]);
  if (existing) {
    return NextResponse.json(
      { error: "A redirect for this source already exists" },
      { status: 409 }
    );
  }

  const id = await insert(
    "INSERT INTO redirects (source, destination, status_code, is_active) VALUES (?, ?, ?, ?)",
    [data.source, data.destination, data.status_code, data.is_active ?? 1]
  );
  await logAudit(auth.userId, "redirect.create", "redirect", id, null, { source: data.source }, request);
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

  const parsed = redirectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const duplicate = await queryOne<{ id: number }>(
    "SELECT id FROM redirects WHERE source = ? AND id != ?",
    [data.source, id]
  );
  if (duplicate) {
    return NextResponse.json(
      { error: "A redirect for this source already exists" },
      { status: 409 }
    );
  }

  await execute(
    "UPDATE redirects SET source = ?, destination = ?, status_code = ?, is_active = ? WHERE id = ?",
    [data.source, data.destination, data.status_code, data.is_active ?? 1, id]
  );
  await logAudit(auth.userId, "redirect.update", "redirect", id, null, { source: data.source }, request);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await execute("DELETE FROM redirects WHERE id = ?", [id]);
  await logAudit(auth.userId, "redirect.delete", "redirect", id, null, null, request);
  return NextResponse.json({ success: true });
}
