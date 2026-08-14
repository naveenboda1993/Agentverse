import { NextResponse } from "next/server";
import { industrySchema } from "@/lib/validation";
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

  const industry = await queryOne<Record<string, unknown>>(
    `SELECT i.*, seo.seo_title, seo.meta_description
     FROM industries i
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'industry' AND seo.entity_id = i.id
     WHERE i.id = ?`,
    [id]
  );
  if (!industry) {
    return NextResponse.json({ error: "Industry not found" }, { status: 404 });
  }
  return NextResponse.json({ industry });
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

  const parsed = industrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const slug = slugifyStr(data.slug || data.title);

  try {
    const existing = await queryOne<{ id: number }>("SELECT id FROM industries WHERE id = ?", [
      numericId,
    ]);
    if (!existing) {
      return NextResponse.json({ error: "Industry not found" }, { status: 404 });
    }

    const duplicate = await queryOne<{ id: number }>(
      "SELECT id FROM industries WHERE slug = ? AND id != ?",
      [slug, numericId]
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "An industry with this slug already exists" },
        { status: 409 }
      );
    }

    await execute(
      `UPDATE industries SET title = ?, slug = ?, short_description = ?, description = ?,
        status = ?, sort_order = ? WHERE id = ?`,
      [
        data.title,
        slug,
        data.short_description || null,
        data.description || null,
        data.status,
        data.sort_order || 0,
        numericId,
      ]
    );

    await upsertSeoMetadata("industry", numericId, data.seo_title, data.meta_description);

    await logAudit(
      auth.userId,
      "industry.update",
      "industry",
      numericId,
      null,
      { title: data.title },
      request
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update industry" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  await execute("DELETE FROM industries WHERE id = ?", [id]);
  await logAudit(auth.userId, "industry.delete", "industry", Number(id), null, null, request);
  return NextResponse.json({ success: true });
}
