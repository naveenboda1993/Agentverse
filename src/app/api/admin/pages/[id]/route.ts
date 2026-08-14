import { NextResponse } from "next/server";
import { pageSchema } from "@/lib/validation";
import { queryOne, execute } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const page = await queryOne<Record<string, unknown>>(
    `SELECT p.*, seo.seo_title, seo.meta_description
     FROM pages p
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'page' AND seo.entity_id = p.id
     WHERE p.id = ?`,
    [id]
  );
  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }
  return NextResponse.json({ page });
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
    const existing = await queryOne<{ id: number }>("SELECT id FROM pages WHERE id = ?", [
      numericId,
    ]);
    if (!existing) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }

    const duplicate = await queryOne<{ id: number }>(
      "SELECT id FROM pages WHERE slug = ? AND id != ?",
      [slug, numericId]
    );
    if (duplicate) {
      return NextResponse.json({ error: "A page with this slug already exists" }, { status: 409 });
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    await execute(
      `UPDATE pages SET title = ?, slug = ?, content = ?, template = ?, status = ?,
        published_at = COALESCE(published_at, ?) WHERE id = ?`,
      [
        data.title,
        slug,
        data.content || null,
        data.template || "default",
        data.status,
        publishedAt,
        numericId,
      ]
    );

    await upsertSeoMetadata("page", numericId, data.seo_title, data.meta_description);

    await logAudit(
      auth.userId,
      "page.update",
      "page",
      numericId,
      null,
      { title: data.title },
      request
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update page" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  await execute("DELETE FROM pages WHERE id = ?", [id]);
  await logAudit(auth.userId, "page.delete", "page", Number(id), null, null, request);
  return NextResponse.json({ success: true });
}
