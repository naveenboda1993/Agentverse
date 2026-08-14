import { NextResponse } from "next/server";
import { caseStudySchema } from "@/lib/validation";
import { query, queryOne, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const caseStudies = await query<Record<string, unknown>>(
    `SELECT id, title, slug, client, industry, summary, status, published_at, updated_at
     FROM case_studies ORDER BY id DESC LIMIT 200`
  );
  return NextResponse.json({ caseStudies });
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
    const existing = await queryOne("SELECT id FROM case_studies WHERE slug = ?", [slug]);
    if (existing) {
      return NextResponse.json(
        { error: "A case study with this slug already exists" },
        { status: 409 }
      );
    }

    const publishedAt = data.status === "published" ? new Date() : null;

    const id = await insert(
      `INSERT INTO case_studies
       (title, slug, client, industry, summary, challenge, solution, technology, architecture,
        implementation, results, lessons, status, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
      ]
    );

    if (data.seo_title || data.meta_description) {
      await upsertSeoMetadata("case_study", id, data.seo_title, data.meta_description);
    }

    await logAudit(auth.userId, "case_study.create", "case_study", id, null, { title: data.title }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "Could not create case study" }, { status: 500 });
  }
}
