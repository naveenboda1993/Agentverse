import { NextResponse } from "next/server";
import { learnSchema } from "@/lib/validation";
import { queryOne, execute, readingTime } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const article = await queryOne<Record<string, unknown>>(
    `SELECT a.*, seo.seo_title, seo.meta_description
     FROM educational_articles a
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'learn' AND seo.entity_id = a.id
     WHERE a.id = ?`,
    [id]
  );
  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }
  return NextResponse.json({ article });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  const numericId = Number(id);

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
    const existing = await queryOne<{ id: number }>(
      "SELECT id FROM educational_articles WHERE id = ?",
      [numericId]
    );
    if (!existing) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const duplicate = await queryOne<{ id: number }>(
      "SELECT id FROM educational_articles WHERE slug = ? AND id != ?",
      [slug, numericId]
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "An article with this slug already exists" },
        { status: 409 }
      );
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    await execute(
      `UPDATE educational_articles SET
         title = ?, slug = ?, category = ?, excerpt = ?, content = ?,
         status = ?, published_at = COALESCE(published_at, ?), reading_time = ?
       WHERE id = ?`,
      [
        data.title,
        slug,
        data.category,
        data.excerpt || null,
        data.content,
        data.status,
        publishedAt,
        readingTime(data.content),
        numericId,
      ]
    );

    await upsertSeoMetadata("learn", numericId, data.seo_title, data.meta_description);

    await logAudit(
      auth.userId,
      "learn.update",
      "learn",
      numericId,
      null,
      { title: data.title },
      request
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update article" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  await execute("DELETE FROM educational_articles WHERE id = ?", [id]);
  await logAudit(auth.userId, "learn.delete", "learn", Number(id), null, null, request);
  return NextResponse.json({ success: true });
}
