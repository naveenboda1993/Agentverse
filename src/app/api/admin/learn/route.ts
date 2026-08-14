import { NextResponse } from "next/server";
import { learnSchema } from "@/lib/validation";
import { query, queryOne, insert, readingTime } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const articles = await query<Record<string, unknown>>(
    `SELECT a.id, a.title, a.slug, a.category, a.status, a.published_at, a.reading_time,
            u.name AS author
     FROM educational_articles a
     LEFT JOIN users u ON u.id = a.author_id
     ORDER BY a.id DESC LIMIT 200`
  );
  return NextResponse.json({ articles });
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

  const parsed = learnSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const slug = slugifyStr(data.slug || data.title);

  try {
    const existing = await queryOne("SELECT id FROM educational_articles WHERE slug = ?", [slug]);
    if (existing) {
      return NextResponse.json(
        { error: "An article with this slug already exists" },
        { status: 409 }
      );
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    const id = await insert(
      `INSERT INTO educational_articles
       (author_id, title, slug, category, excerpt, content, status, published_at, reading_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        auth.userId,
        data.title,
        slug,
        data.category,
        data.excerpt || null,
        data.content,
        data.status,
        publishedAt,
        readingTime(data.content),
      ]
    );

    if (data.seo_title || data.meta_description) {
      await upsertSeoMetadata("learn", id, data.seo_title, data.meta_description);
    }

    await logAudit(auth.userId, "learn.create", "learn", id, null, { title: data.title }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "Could not create article" }, { status: 500 });
  }
}
