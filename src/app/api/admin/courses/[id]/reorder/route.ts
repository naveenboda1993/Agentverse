import { NextResponse } from "next/server";
import { execute, query } from "@/lib/db";
import { requireApiAdmin, ROLES } from "@/lib/admin";
import { reorderSchema } from "@/lib/lms/validation";

/**
 * Saves the full curriculum order: { modules: [{ id, lessons: [lessonId…] }] }.
 * Lessons may move between modules. Only ids belonging to this course are touched.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const courseId = Number((await params).id);

  const parsed = reorderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid order" }, { status: 400 });

  const modules = new Set(
    (await query<{ id: number }>("SELECT id FROM course_modules WHERE course_id = ?", [courseId])).map((r) => r.id)
  );
  const lessons = new Set(
    (await query<{ id: number }>("SELECT id FROM course_lessons WHERE course_id = ?", [courseId])).map((r) => r.id)
  );

  let mi = 0;
  for (const m of parsed.data.modules) {
    if (!modules.has(m.id)) continue;
    await execute("UPDATE course_modules SET sort_order = ? WHERE id = ?", [++mi, m.id]);
    let li = 0;
    for (const lessonId of m.lessons) {
      if (!lessons.has(lessonId)) continue;
      await execute("UPDATE course_lessons SET module_id = ?, sort_order = ? WHERE id = ?", [m.id, ++li, lessonId]);
    }
  }
  return NextResponse.json({ success: true });
}
