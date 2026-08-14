import { NextResponse } from "next/server";
import { contentCalendarSchema } from "@/lib/validation";
import { query, execute, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

const LIST_SQL = `SELECT cc.*, u.name AS author_name
   FROM content_calendar cc
   LEFT JOIN users u ON u.id = cc.author_id
   ORDER BY cc.publish_date ASC, cc.id DESC`;

function values(d: ReturnType<typeof contentCalendarSchema.parse>) {
  return [
    d.content_title,
    d.target_keyword || null,
    d.content_type || null,
    d.category || null,
    d.author_id || null,
    d.publish_date || null,
    d.status,
    d.seo_score ?? null,
    d.aeo_status || "not_started",
    d.geo_status || "not_started",
    d.internal_links || null,
    d.external_references || null,
  ];
}

const INSERT_SQL = `INSERT INTO content_calendar
  (content_title, target_keyword, content_type, category, author_id, publish_date, status,
   seo_score, aeo_status, geo_status, internal_links, external_references)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

const UPDATE_SQL = `UPDATE content_calendar SET
  content_title = ?, target_keyword = ?, content_type = ?, category = ?, author_id = ?,
  publish_date = ?, status = ?, seo_score = ?, aeo_status = ?, geo_status = ?,
  internal_links = ?, external_references = ? WHERE id = ?`;

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const items = await query<Record<string, unknown>>(LIST_SQL);
  return NextResponse.json({ items });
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

  const parsed = contentCalendarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  try {
    const id = await insert(INSERT_SQL, values(data));
    await logAudit(auth.userId, "content_calendar.create", "content_calendar", id, null, {
      content_title: data.content_title,
    }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "Could not create entry" }, { status: 500 });
  }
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

  const parsed = contentCalendarSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  try {
    await execute(UPDATE_SQL, [...values(data), id]);
    await logAudit(auth.userId, "content_calendar.update", "content_calendar", id, null, {
      content_title: data.content_title,
    }, request);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update entry" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await execute("DELETE FROM content_calendar WHERE id = ?", [id]);
  await logAudit(auth.userId, "content_calendar.delete", "content_calendar", id, null, null, request);
  return NextResponse.json({ success: true });
}
