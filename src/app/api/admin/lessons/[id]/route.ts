import { NextResponse } from "next/server";
import { execute, insert, query, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { lessonSchema } from "@/lib/lms/validation";
import { isSupportedVideoUrl } from "@/lib/lms/video";
import { deleteUpload } from "@/lib/storage";

type Ctx = { params: Promise<{ id: string }> };

async function lessonId(params: Ctx["params"]) {
  const id = Number((await params).id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PUT(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const id = await lessonId(params);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const parsed = lessonSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: `${issue?.path.join(".") || "Form"}: ${issue?.message || "invalid"}` }, { status: 400 });
  }
  const d = parsed.data;

  const lesson = await queryOne<{ course_id: number }>("SELECT course_id FROM course_lessons WHERE id = ?", [id]);
  if (!lesson) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  if (!(await queryOne("SELECT id FROM course_modules WHERE id = ? AND course_id = ?", [d.module_id, lesson.course_id]))) {
    return NextResponse.json({ error: "Module not found in this course" }, { status: 400 });
  }
  if (d.lesson_type === "video" && d.video_url && !isSupportedVideoUrl(d.video_url)) {
    return NextResponse.json(
      { error: "Video link must be a YouTube, Vimeo or Bunny Stream URL" },
      { status: 400 }
    );
  }
  if (d.lesson_type === "quiz" && d.questions) {
    const bad = d.questions.findIndex((q) => q.correct_index >= q.options.length);
    if (bad >= 0) return NextResponse.json({ error: `Question ${bad + 1}: pick the correct answer` }, { status: 400 });
  }

  await execute(
    `UPDATE course_lessons SET module_id = ?, title = ?, lesson_type = ?, video_url = ?, duration_minutes = ?,
       content = ?, is_preview = ?, pass_score = ? WHERE id = ?`,
    [
      d.module_id,
      d.title,
      d.lesson_type,
      d.video_url || null,
      d.duration_minutes ?? null,
      d.content || null,
      d.is_preview ? 1 : 0,
      d.pass_score ?? 70,
      id,
    ]
  );

  // Quiz questions are replaced as a set (simple and consistent).
  if (d.lesson_type === "quiz" && d.questions) {
    await execute("DELETE FROM quiz_questions WHERE lesson_id = ?", [id]);
    let i = 0;
    for (const q of d.questions) {
      await insert(
        `INSERT INTO quiz_questions (lesson_id, question, options_json, correct_index, explanation, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, q.question, JSON.stringify(q.options), q.correct_index, q.explanation || null, ++i]
      );
    }
  }

  await logAudit(auth.userId, "lesson.update", "lesson", id, null, { title: d.title }, request);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const id = await lessonId(params);
  if (!id) return NextResponse.json({ error: "Invalid id" }, { status: 400 });

  const files = await query<{ kind: "lms" | "submissions"; file_name: string }>(
    `SELECT 'lms' AS kind, file_name FROM lesson_resources WHERE lesson_id = ? AND file_name IS NOT NULL
     UNION ALL
     SELECT 'submissions' AS kind, file_name FROM assignment_submissions WHERE lesson_id = ? AND file_name IS NOT NULL`,
    [id, id]
  );
  await execute("DELETE FROM course_lessons WHERE id = ?", [id]);
  for (const f of files) await deleteUpload(f.kind, f.file_name);
  await logAudit(auth.userId, "lesson.delete", "lesson", id, null, null, request);
  return NextResponse.json({ success: true });
}
