import { NextResponse } from "next/server";
import { requireSameOrigin } from "@/lib/admin";
import { requireEnrolledLesson } from "@/lib/lms/api";
import { completeLesson } from "@/lib/lms/queries";

/** Mark a video/reading lesson complete. Quizzes and assignments complete via their own flows. */
export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const body = (await request.json().catch(() => ({}))) as { lessonId?: unknown };
  const ctx = await requireEnrolledLesson(body.lessonId);
  if (ctx instanceof NextResponse) return ctx;

  if (ctx.lesson.lesson_type === "quiz" || ctx.lesson.lesson_type === "assignment") {
    return NextResponse.json(
      { error: "Quizzes are completed by passing them, assignments once approved." },
      { status: 400 }
    );
  }
  const result = await completeLesson(ctx.student.id, ctx.lesson.course_id, ctx.lesson.id);
  return NextResponse.json({ success: true, ...result });
}
