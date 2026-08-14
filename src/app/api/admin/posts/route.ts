import { NextResponse } from "next/server";
import { postSchema } from "@/lib/validation";
import { insert, query, queryOne, execute, readingTime } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const posts = await query<Record<string, unknown>>(
    `SELECT p.id, p.title, p.slug, p.status, p.is_featured, p.published_at, p.reading_time,
            c.name AS category
     FROM posts p
     LEFT JOIN post_categories c ON c.id = p.category_id
     ORDER BY p.id DESC LIMIT 200`
  );
  return NextResponse.json({ posts });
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
    const existing = await queryOne("SELECT id FROM posts WHERE slug = ?", [slug]);
    if (existing) {
      return NextResponse.json({ error: "A post with this slug already exists" }, { status: 409 });
    }

    const publishedAt =
      data.status === "published" ? new Date() : data.status === "scheduled" ? null : null;

    const id = await insert(
      `INSERT INTO posts
       (author_id, category_id, title, slug, excerpt, content, featured_image, status, is_featured, published_at, reading_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        auth.userId,
        data.category_id || null,
        data.title,
        slug,
        data.excerpt || null,
        data.content,
        data.featured_image || null,
        data.status,
        publishedAt,
        readingTime(data.content),
      ]
    );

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
          id,
          tag.id,
        ]);
      }
    }

    if (data.seo_title || data.meta_description) {
      await upsertSeoMetadata("post", id, data.seo_title, data.meta_description);
    }

    await logAudit(auth.userId, "post.create", "post", id, null, { title: data.title }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "Could not create post" }, { status: 500 });
  }
}
