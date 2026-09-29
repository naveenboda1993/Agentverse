import { NextResponse } from "next/server";
import { insert, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { newLessonSchema } from "@/lib/lms/validation";

/** Create a lesson at the end of a module; the editor then opens it. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const courseId = Number((await params).id);

  const parsed = newLessonSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Title and type are required" }, { status: 400 });
  const d = parsed.data;

  if (!(await queryOne("SELECT id FROM course_modules WHERE id = ? AND course_id = ?", [d.module_id, courseId]))) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }
  const max = await queryOne<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM course_lessons WHERE module_id = ?", [d.module_id]);
  const id = await insert(
    "INSERT INTO course_lessons (course_id, module_id, title, lesson_type, sort_order) VALUES (?, ?, ?, ?, ?)",
    [courseId, d.module_id, d.title, d.lesson_type, Number(max?.m ?? 0) + 1]
  );
  await logAudit(auth.userId, "lesson.create", "lesson", id, null, { title: d.title, course: courseId }, request);
  return NextResponse.json({ success: true, id });
}
