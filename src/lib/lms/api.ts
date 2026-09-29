import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { getStudent, type StudentUser } from "@/lib/student-auth";
import { getEnrollment } from "./queries";
import type { Enrollment, Lesson } from "./types";

export type LessonContext = {
  student: StudentUser;
  lesson: Lesson;
  enrollment: Enrollment;
};

/**
 * Shared guard for learner APIs: signed-in student, lesson in a published
 * course, and an enrollment in that course. Returns a response on failure.
 */
export async function requireEnrolledLesson(lessonId: unknown): Promise<LessonContext | NextResponse> {
  const student = await getStudent();
  if (!student) return NextResponse.json({ error: "Please sign in" }, { status: 401 });

  const id = Number(lessonId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid lesson" }, { status: 400 });
  }
  const lesson = await queryOne<Lesson & { course_status: string }>(
    `SELECT l.id, l.course_id, l.module_id, l.title, l.lesson_type, l.video_url, l.duration_minutes,
            l.content, l.is_preview, l.pass_score, l.sort_order, c.status AS course_status
     FROM course_lessons l JOIN courses c ON c.id = l.course_id
     WHERE l.id = ?`,
    [id]
  );
  if (!lesson || lesson.course_status !== "published") {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }
  const enrollment = await getEnrollment(student.id, lesson.course_id);
  if (!enrollment) {
    return NextResponse.json({ error: "Enroll in this course first" }, { status: 403 });
  }
  return { student, lesson, enrollment };
}
