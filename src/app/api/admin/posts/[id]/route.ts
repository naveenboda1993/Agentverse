import { NextResponse } from "next/server";
import { postSchema } from "@/lib/validation";
import { query, queryOne, execute, insert, readingTime } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const post = await queryOne<Record<string, unknown>>(
    `SELECT p.*, c.name AS category, c.id AS category_id,
            seo.seo_title, seo.meta_description
     FROM posts p
     LEFT JOIN post_categories c ON c.id = p.category_id
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'post' AND seo.entity_id = p.id
     WHERE p.id = ?`,
    [id]
  );
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const tagRows = await query<{ name: string }>(
    `SELECT t.name FROM post_tags t
     JOIN post_tag_relations r ON r.tag_id = t.id
     WHERE r.post_id = ?`,
    [id]
  );
  return NextResponse.json({ post: { ...post, tags: tagRows.map((t) => t.name).join(", ") } });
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

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const slug = slugifyStr(data.slug || data.title);

  try {
    const existing = await queryOne<{ id: number }>("SELECT id FROM posts WHERE id = ?", [numericId]);
    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    const duplicate = await queryOne<{ id: number }>(
      "SELECT id FROM posts WHERE slug = ? AND id != ?",
      [slug, numericId]
    );
    if (duplicate) {
      return NextResponse.json({ error: "A post with this slug already exists" }, { status: 409 });
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    await execute(
      `UPDATE posts SET
         category_id = ?, title = ?, slug = ?, excerpt = ?, content = ?,
         featured_image = ?, status = ?, published_at = COALESCE(published_at, ?), reading_time = ?
       WHERE id = ?`,
      [
        data.category_id || null,
        data.title,
        slug,
        data.excerpt || null,
        data.content,
        data.featured_image || null,
        data.status,
        publishedAt,
        readingTime(data.content),
        numericId,
      ]
    );

    await execute("DELETE FROM post_tag_relations WHERE post_id = ?", [numericId]);
    if (data.tags) {
      const tagNames = data.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      for (const name of tagNames) {
        const tagSlug = slugifyStr(name);
        let tag = await queryOne<{ id: number }>("SELECT id FROM post_tags WHERE slug = ?", [
          tagSlug,
        ]);
        if (!tag) {
          const tagId = await insert("INSERT INTO post_tags (name, slug) VALUES (?, ?)", [
            name,
            tagSlug,
          ]);
          tag = { id: tagId };
        }
        await execute("INSERT IGNORE INTO post_tag_relations (post_id, tag_id) VALUES (?, ?)", [
          numericId,
          tag.id,
        ]);
      }
    }

    await upsertSeoMetadata("post", numericId, data.seo_title, data.meta_description);

    await logAudit(
      auth.userId,
      "post.update",
      "post",
      numericId,
      null,
      { title: data.title },
      request
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update post" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const existing = await queryOne<{ id: number }>("SELECT id FROM posts WHERE id = ?", [id]);
  if (!existing) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  await execute("DELETE FROM posts WHERE id = ?", [id]);
  await logAudit(auth.userId, "post.delete", "post", Number(id), null, null, request);
  return NextResponse.json({ success: true });
}
