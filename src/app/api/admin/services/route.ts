import { NextResponse } from "next/server";
import { sectionSchema } from "@/lib/validation";
import { query, queryOne, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, upsertSeoMetadata, ROLES } from "@/lib/admin";
import { slugify as slugifyStr } from "@/lib/seo";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const services = await query<Record<string, unknown>>(
    `SELECT id, title, slug, icon, short_description, status, sort_order, updated_at
     FROM services ORDER BY sort_order ASC, id ASC`
  );
  return NextResponse.json({ services });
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
    const existing = await queryOne("SELECT id FROM services WHERE slug = ?", [slug]);
    if (existing) {
      return NextResponse.json(
        { error: "A service with this slug already exists" },
        { status: 409 }
      );
    }

    const id = await insert(
      `INSERT INTO services (title, slug, icon, short_description, description, status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.title,
        slug,
        data.icon || null,
        data.short_description || null,
        data.description || null,
        data.status,
        data.sort_order || 0,
      ]
    );

    if (data.seo_title || data.meta_description) {
      await upsertSeoMetadata("service", id, data.seo_title, data.meta_description);
    }

    await logAudit(auth.userId, "service.create", "service", id, null, { title: data.title }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "Could not create service" }, { status: 500 });
  }
}
