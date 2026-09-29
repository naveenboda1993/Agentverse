import { NextResponse } from "next/server";
import { z } from "zod";
import { execute, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { checkCourseCompletion } from "@/lib/lms/queries";

const reviewSchema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["approved", "needs_revision"]),
  feedback: z.string().trim().max(10000).optional().or(z.literal("")),
});

/** Review an assignment: approve (completes the lesson) or request changes. */
export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid review" }, { status: 400 });
  const { id, status, feedback } = parsed.data;
  if (status === "needs_revision" && !feedback) {
    return NextResponse.json({ error: "Tell the learner what to change" }, { status: 400 });
  }

  const sub = await queryOne<{ student_id: number; lesson_id: number; course_id: number }>(
    "SELECT student_id, lesson_id, course_id FROM assignment_submissions WHERE id = ?",
    [id]
  );
  if (!sub) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

  await execute(
    "UPDATE assignment_submissions SET status = ?, feedback = ?, reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
    [status, feedback || null, auth.userId, id]
  );

  let certificateCode: string | null = null;
  if (status === "approved") {
    await execute("INSERT IGNORE INTO lesson_progress (student_id, lesson_id, course_id) VALUES (?, ?, ?)", [
      sub.student_id,
      sub.lesson_id,
      sub.course_id,
    ]);
    certificateCode = (await checkCourseCompletion(sub.student_id, sub.course_id)).certificateCode;
  } else {
    await execute("DELETE FROM lesson_progress WHERE student_id = ? AND lesson_id = ?", [sub.student_id, sub.lesson_id]);
  }

  await logAudit(auth.userId, `submission.${status}`, "assignment_submission", id, null, { status }, request);
  return NextResponse.json({ success: true, certificateCode });
}
