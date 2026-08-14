import { NextResponse } from "next/server";
import { caseStudySchema } from "@/lib/validation";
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

  const caseStudy = await queryOne<Record<string, unknown>>(
    `SELECT cs.*, seo.seo_title, seo.meta_description
     FROM case_studies cs
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'case_study' AND seo.entity_id = cs.id
     WHERE cs.id = ?`,
    [id]
  );
  if (!caseStudy) {
    return NextResponse.json({ error: "Case study not found" }, { status: 404 });
  }
  return NextResponse.json({ caseStudy });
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

  const parsed = caseStudySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;
  const slug = slugifyStr(data.slug || data.title);

  try {
    const existing = await queryOne<{ id: number }>("SELECT id FROM case_studies WHERE id = ?", [
      numericId,
    ]);
    if (!existing) {
      return NextResponse.json({ error: "Case study not found" }, { status: 404 });
    }

    const duplicate = await queryOne<{ id: number }>(
      "SELECT id FROM case_studies WHERE slug = ? AND id != ?",
      [slug, numericId]
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "A case study with this slug already exists" },
        { status: 409 }
      );
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    await execute(
      `UPDATE case_studies SET
         title = ?, slug = ?, client = ?, industry = ?, summary = ?,
         challenge = ?, solution = ?, technology = ?, architecture = ?,
         implementation = ?, results = ?, lessons = ?, status = ?,
         published_at = COALESCE(published_at, ?)
       WHERE id = ?`,
      [
        data.title,
        slug,
        data.client || null,
        data.industry || null,
        data.summary || null,
        data.challenge || null,
        data.solution || null,
        data.technology || null,
        data.architecture || null,
        data.implementation || null,
        data.results || null,
        data.lessons || null,
        data.status,
        publishedAt,
        numericId,
      ]
    );

    await upsertSeoMetadata("case_study", numericId, data.seo_title, data.meta_description);

    await logAudit(
      auth.userId,
      "case_study.update",
      "case_study",
      numericId,
      null,
      { title: data.title },
      request
    );
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not update case study" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;
  if (!/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  await execute("DELETE FROM case_studies WHERE id = ?", [id]);
  await logAudit(auth.userId, "case_study.delete", "case_study", Number(id), null, null, request);
  return NextResponse.json({ success: true });
}
