import { NextResponse } from "next/server";
import { execute, queryOne } from "@/lib/db";
import { requireSameOrigin } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";
import { getStudent } from "@/lib/student-auth";

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const student = await getStudent();
  if (!student) return NextResponse.json({ error: "Please sign in" }, { status: 401 });
  if (!rateLimit(`enroll:${student.id}`, 30, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { courseId?: unknown };
  const courseId = Number(body.courseId);
  const course = Number.isInteger(courseId)
    ? await queryOne<{ id: number; slug: string }>(
        "SELECT id, slug FROM courses WHERE id = ? AND status = 'published'",
        [courseId]
      )
    : null;
  if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  await execute("INSERT IGNORE INTO course_enrollments (student_id, course_id) VALUES (?, ?)", [
    student.id,
    course.id,
  ]);
  return NextResponse.json({ success: true, next: `/courses/${course.slug}/learn` });
}
