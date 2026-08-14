import { NextResponse } from "next/server";
import { sectionSchema } from "@/lib/validation";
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

  const service = await queryOne<Record<string, unknown>>(
    `SELECT s.*, seo.seo_title, seo.meta_description
     FROM services s
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'service' AND seo.entity_id = s.id
     WHERE s.id = ?`,
    [id]
  );
  if (!service) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }
  return NextResponse.json({ service });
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

  const parsed = sectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const slug = slugifyStr(data.slug || data.title);

  try {
    const existing = await queryOne<{ id: number }>("SELECT id FROM services WHERE id = ?", [
      numericId,
    ]);
    if (!existing) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const duplicate = await queryOne<{ id: number }>(
      "SELECT id FROM services WHERE slug = ? AND id != ?",
      [slug, numericId]
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "A service with this slug already exists" },
        { status: 409 }
      );
    }

    await execute(
      `UPDATE services SET title = ?, slug = ?, icon = ?, short_description = ?, description = ?,
        status = ?, sort_order = ? WHERE id = ?`,
      [
        data.title,
        slug,
        data.icon || null,
        data.short_description || null,
        data.description || null,
        data.status,
        data.sort_order || 0,
        numericId,
      ]
    );

    await upsertSeoMetadata("service", numericId, data.seo_title, data.meta_description);

    await logAudit(
      auth.userId,
      "service.update",
      "service",
      numericId,
      null,
      { title: data.title },
      request
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update service" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  await execute("DELETE FROM services WHERE id = ?", [id]);
  await logAudit(auth.userId, "service.delete", "service", Number(id), null, null, request);
  return NextResponse.json({ success: true });
}
