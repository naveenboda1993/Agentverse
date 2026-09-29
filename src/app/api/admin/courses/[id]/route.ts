import { NextResponse } from "next/server";
import { execute, query, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { slugify } from "@/lib/seo";
import { courseSchema } from "@/lib/lms/validation";
import { deleteUpload } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

async function courseId(params: Ctx["params"]) {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const id = await courseId(params);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const parsed = courseSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Validation failed" }, { status: 400 });
  }
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!(await queryOne("SELECT id FROM courses WHERE id = ?", [id]))) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  if (await queryOne("SELECT id FROM courses WHERE slug = ? AND id != ?", [slug, id])) {
    return NextResponse.json({ error: "A course with this slug already exists" }, { status: 409 });
  }

  await execute(
    `UPDATE courses SET title = ?, slug = ?, subtitle = ?, description = ?, what_you_learn = ?, thumbnail_url = ?,
       category = ?, level = ?, duration_label = ?, instructor_name = ?, instructor_bio = ?, status = ?,
       is_featured = ?, certificate_enabled = ?, sort_order = ?, seo_title = ?, meta_description = ?
     WHERE id = ?`,
    [
      d.title, slug, d.subtitle || null, d.description || null, d.what_you_learn || null, d.thumbnail_url || null,
      d.category || null, d.level, d.duration_label || null, d.instructor_name || null, d.instructor_bio || null,
      d.status, d.is_featured ? 1 : 0, d.certificate_enabled === false ? 0 : 1, d.sort_order || 0,
      d.seo_title || null, d.meta_description || null, id,
    ]
  );
  await logAudit(auth.userId, "course.update", "course", id, null, { title: d.title, status: d.status }, request);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: Ctx) {
  // Deleting a course removes enrollments, progress and submissions — admins/editors only.
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;
  const id = await courseId(params);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const files = await query<{ kind: "lms" | "submissions"; file_name: string }>(
    `SELECT 'lms' AS kind, r.file_name FROM lesson_resources r JOIN course_lessons l ON l.id = r.lesson_id
       WHERE l.course_id = ? AND r.file_name IS NOT NULL
     UNION ALL
     SELECT 'submissions' AS kind, file_name FROM assignment_submissions WHERE course_id = ? AND file_name IS NOT NULL`,
    [id, id]
  );
  await execute("DELETE FROM assignment_submissions WHERE course_id = ?", [id]);
  await execute("DELETE FROM courses WHERE id = ?", [id]); // cascades modules, lessons, enrollments…
  for (const f of files) await deleteUpload(f.kind, f.file_name);
  await logAudit(auth.userId, "course.delete", "course", id, null, null, request);
  return NextResponse.json({ success: true });
}
