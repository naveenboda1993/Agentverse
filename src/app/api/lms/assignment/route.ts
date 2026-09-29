import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { execute, insert } from "@/lib/db";
import { requireSameOrigin } from "@/lib/admin";
import { rateLimit } from "@/lib/rate-limit";
import { requireEnrolledLesson } from "@/lib/lms/api";
import { getSubmission } from "@/lib/lms/queries";
import { detectLmsUpload } from "@/lib/lms/files";
import { saveUpload, deleteUpload } from "@/lib/storage";

const MAX_FILE = 10 * 1024 * 1024;
const ALLOWED = ["pdf", "docx", "pptx", "xlsx", "zip", "png", "jpg", "webp"];

/** Submit or resubmit an assignment (text, link and/or file). */
export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const ctx = await requireEnrolledLesson(form.get("lessonId"));
  if (ctx instanceof NextResponse) return ctx;
  if (ctx.lesson.lesson_type !== "assignment") {
    return NextResponse.json({ error: "Not an assignment" }, { status: 400 });
  }
  if (!rateLimit(`assignment:${ctx.student.id}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many submissions. Try again later." }, { status: 429 });
  }

  const existing = await getSubmission(ctx.student.id, ctx.lesson.id);
  if (existing?.status === "approved") {
    return NextResponse.json({ error: "This assignment is already approved." }, { status: 400 });
  }

  const answerText = String(form.get("answer_text") || "").trim().slice(0, 50_000);
  const linkRaw = String(form.get("link_url") || "").trim();
  let linkUrl: string | null = null;
  if (linkRaw) {
    try {
      const u = new URL(linkRaw);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      linkUrl = u.toString().slice(0, 500);
    } catch {
      return NextResponse.json({ error: "Please enter a valid link (https://…)" }, { status: 400 });
    }
  }

  let fileName: string | null = null;
  let originalName: string | null = null;
  const file = form.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE) {
      return NextResponse.json({ error: "File must be under 10 MB" }, { status: 400 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectLmsUpload(buffer, file.name, ALLOWED);
    if (!ext) {
      return NextResponse.json(
        { error: "Upload a PDF, Word, PowerPoint, Excel, ZIP or image file" },
        { status: 400 }
      );
    }
    fileName = `${randomUUID()}.${ext}`;
    originalName = file.name.slice(0, 255);
    await saveUpload("submissions", fileName, buffer);
  }

  const keepOldFile = !fileName && existing?.file_name;
  if (!answerText && !linkUrl && !fileName && !keepOldFile) {
    return NextResponse.json({ error: "Add an answer, a link or a file" }, { status: 400 });
  }

  try {
    if (existing) {
      await execute(
        `UPDATE assignment_submissions
         SET answer_text = ?, link_url = ?, file_name = ?, original_file_name = ?,
             status = 'submitted', submitted_at = NOW()
         WHERE id = ?`,
        [
          answerText || null,
          linkUrl,
          fileName ?? existing.file_name,
          fileName ? originalName : existing.original_file_name,
          existing.id,
        ]
      );
      if (fileName && existing.file_name) await deleteUpload("submissions", existing.file_name);
    } else {
      await insert(
        `INSERT INTO assignment_submissions
           (student_id, lesson_id, course_id, answer_text, link_url, file_name, original_file_name)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [ctx.student.id, ctx.lesson.id, ctx.lesson.course_id, answerText || null, linkUrl, fileName, originalName]
      );
    }
  } catch {
    if (fileName) await deleteUpload("submissions", fileName);
    return NextResponse.json({ error: "Could not save your submission" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
