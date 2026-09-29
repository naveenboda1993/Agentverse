import { NextResponse } from "next/server";
import { insert, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { slugify } from "@/lib/seo";
import { courseSchema } from "@/lib/lms/validation";

export async function POST(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const parsed = courseSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Validation failed" }, { status: 400 });
  }
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return NextResponse.json({ error: "Please provide a valid slug" }, { status: 400 });
  if (await queryOne("SELECT id FROM courses WHERE slug = ?", [slug])) {
    return NextResponse.json({ error: "A course with this slug already exists" }, { status: 409 });
  }

  const id = await insert(
    `INSERT INTO courses (title, slug, subtitle, description, what_you_learn, thumbnail_url, category, level,
       duration_label, instructor_name, instructor_bio, status, is_featured, certificate_enabled, sort_order,
       seo_title, meta_description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      d.title, slug, d.subtitle || null, d.description || null, d.what_you_learn || null, d.thumbnail_url || null,
      d.category || null, d.level, d.duration_label || null, d.instructor_name || null, d.instructor_bio || null,
      d.status, d.is_featured ? 1 : 0, d.certificate_enabled === false ? 0 : 1, d.sort_order || 0,
      d.seo_title || null, d.meta_description || null,
    ]
  );
  await logAudit(auth.userId, "course.create", "course", id, null, { title: d.title }, request);
  return NextResponse.json({ success: true, id });
}
