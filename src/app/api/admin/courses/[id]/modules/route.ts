import { NextResponse } from "next/server";
import { execute, insert, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { moduleSchema } from "@/lib/lms/validation";

type Ctx = { params: Promise<{ id: string }> };

async function ids(request: Request, params: Ctx["params"]) {
  const courseId = Number((await params).id);
  const moduleId = Number(new URL(request.url).searchParams.get("moduleId"));
  return { courseId: Number.isInteger(courseId) ? courseId : 0, moduleId: Number.isInteger(moduleId) ? moduleId : 0 };
}

/** Add a module at the end of the course. */
export async function POST(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const { courseId } = await ids(request, params);
  if (!(await queryOne("SELECT id FROM courses WHERE id = ?", [courseId]))) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  const parsed = moduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Module title is required" }, { status: 400 });

  const max = await queryOne<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM course_modules WHERE course_id = ?", [courseId]);
  const id = await insert(
    "INSERT INTO course_modules (course_id, title, description, sort_order) VALUES (?, ?, ?, ?)",
    [courseId, parsed.data.title, parsed.data.description || null, Number(max?.m ?? 0) + 1]
  );
  await logAudit(auth.userId, "course.module_create", "course", courseId, null, { module: id }, request);
  return NextResponse.json({ success: true, id });
}

/** Rename a module (?moduleId=). */
export async function PUT(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const { courseId, moduleId } = await ids(request, params);
  const parsed = moduleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Module title is required" }, { status: 400 });
  const r = await execute("UPDATE course_modules SET title = ?, description = ? WHERE id = ? AND course_id = ?", [
    parsed.data.title,
    parsed.data.description || null,
    moduleId,
    courseId,
  ]);
  if (!r.affectedRows) return NextResponse.json({ error: "Module not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

/** Delete a module and its lessons (?moduleId=). */
export async function DELETE(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const { courseId, moduleId } = await ids(request, params);
  await execute("DELETE FROM course_modules WHERE id = ? AND course_id = ?", [moduleId, courseId]);
  await logAudit(auth.userId, "course.module_delete", "course", courseId, null, { module: moduleId }, request);
  return NextResponse.json({ success: true });
}
