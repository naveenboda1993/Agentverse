import { NextResponse } from "next/server";
import { pageSchema } from "@/lib/validation";
import { query, queryOne, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const pages = await query<Record<string, unknown>>(
    `SELECT p.id, p.title, p.slug, p.template, p.status, p.published_at, p.updated_at,
            u.name AS author
     FROM pages p
     LEFT JOIN users u ON u.id = p.created_by
     ORDER BY p.id DESC LIMIT 200`
  );
  return NextResponse.json({ pages });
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

  const parsed = pageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const slug = slugifyStr(data.slug || data.title);

  try {
    const existing = await queryOne("SELECT id FROM pages WHERE slug = ?", [slug]);
    if (existing) {
      return NextResponse.json({ error: "A page with this slug already exists" }, { status: 409 });
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    const id = await insert(
      `INSERT INTO pages (title, slug, content, template, status, published_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.title,
        slug,
        data.content || null,
        data.template || "default",
        data.status,
        publishedAt,
        auth.userId,
      ]
    );

    if (data.seo_title || data.meta_description) {
      await upsertSeoMetadata("page", id, data.seo_title, data.meta_description);
    }

    await logAudit(auth.userId, "page.create", "page", id, null, { title: data.title }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "Could not create page" }, { status: 500 });
  }
}
