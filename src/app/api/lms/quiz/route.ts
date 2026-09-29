import { NextResponse } from "next/server";
import { insert } from "@/lib/db";
import { requireSameOrigin } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";
import { requireEnrolledLesson } from "@/lib/lms/api";
import { completeLesson, getQuizQuestions } from "@/lib/lms/queries";

/** Grades a quiz on the server (answers never reach the browser before submitting). */
export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const body = (await request.json().catch(() => ({}))) as { lessonId?: unknown; answers?: unknown };
  const ctx = await requireEnrolledLesson(body.lessonId);
  if (ctx instanceof NextResponse) return ctx;
  if (ctx.lesson.lesson_type !== "quiz") {
    return NextResponse.json({ error: "Not a quiz" }, { status: 400 });
  }
  if (!rateLimit(`quiz:${ctx.student.id}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  }

  const questions = await getQuizQuestions(ctx.lesson.id);
  if (questions.length === 0) {
    return NextResponse.json({ error: "This quiz has no questions yet" }, { status: 400 });
  }
  const answers = (body.answers && typeof body.answers === "object" ? body.answers : {}) as Record<string, unknown>;

  let correct = 0;
  const results = questions.map((q) => {
    const chosen = Number(answers[String(q.id)]);
    const isCorrect = chosen === q.correct_index;
    if (isCorrect) correct++;
    return {
      id: q.id,
      chosen: Number.isInteger(chosen) ? chosen : null,
      correct_index: q.correct_index,
      is_correct: isCorrect,
      explanation: q.explanation,
    };
  });

  const score = Math.round((correct / questions.length) * 100);
  const passed = score >= ctx.lesson.pass_score;
  await insert(
    "INSERT INTO quiz_attempts (student_id, lesson_id, score, passed, answers_json) VALUES (?, ?, ?, ?, ?)",
    [ctx.student.id, ctx.lesson.id, score, passed ? 1 : 0, JSON.stringify(answers).slice(0, 10000)]
  );

  const completion = passed
    ? await completeLesson(ctx.student.id, ctx.lesson.course_id, ctx.lesson.id)
    : { courseCompleted: false, certificateCode: null };

  return NextResponse.json({
    score,
    passed,
    pass_score: ctx.lesson.pass_score,
    correct,
    total: questions.length,
    results,
    ...completion,
  });
}
