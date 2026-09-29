import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { execute, insert, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { detectLmsUpload } from "@/lib/lms/files";
import { saveUpload, deleteUpload } from "@/lib/storage";

const MAX_FILE = 25 * 1024 * 1024;
const ALLOWED = ["pdf", "docx", "pptx", "xlsx", "zip", "png", "jpg", "webp", "gif"];

type Ctx = { params: Promise<{ id: string }> };

/** Attach a file upload or an external link to a lesson (multipart: title, file | url). */
export async function POST(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const lessonId = Number((await params).id);
  if (!(await queryOne("SELECT id FROM course_lessons WHERE id = ?", [lessonId]))) {
    return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }
  const file = form.get("file");
  const urlRaw = String(form.get("url") || "").trim();
  let title = String(form.get("title") || "").trim().slice(0, 190);

  let fileName: string | null = null;
  let externalUrl: string | null = null;
  let size: number | null = null;

  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_FILE) return NextResponse.json({ error: "File must be under 25 MB" }, { status: 400 });
    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectLmsUpload(buffer, file.name, ALLOWED);
    if (!ext) {
      return NextResponse.json({ error: "Allowed: PDF, Word, PowerPoint, Excel, ZIP or image" }, { status: 400 });
    }
    fileName = `${randomUUID()}.${ext}`;
    size = file.size;
    await saveUpload("lms", fileName, buffer);
    title ||= file.name.replace(/\.[^.]+$/, "").slice(0, 190);
  } else if (urlRaw) {
    try {
      const u = new URL(urlRaw);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error();
      externalUrl = u.toString().slice(0, 500);
    } catch {
      return NextResponse.json({ error: "Enter a valid https:// link" }, { status: 400 });
    }
    title ||= new URL(externalUrl).hostname;
  } else {
    return NextResponse.json({ error: "Choose a file or enter a link" }, { status: 400 });
  }

  try {
    const max = await queryOne<{ m: number | null }>("SELECT MAX(sort_order) AS m FROM lesson_resources WHERE lesson_id = ?", [lessonId]);
    const id = await insert(
      `INSERT INTO lesson_resources (lesson_id, title, file_name, external_url, size_bytes, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [lessonId, title, fileName, externalUrl, size, Number(max?.m ?? 0) + 1]
    );
    await logAudit(auth.userId, "lesson.resource_add", "lesson", lessonId, null, { title }, request);
    return NextResponse.json({ success: true, id });
  } catch {
    if (fileName) await deleteUpload("lms", fileName);
    return NextResponse.json({ error: "Could not save resource" }, { status: 500 });
  }
}

/** Remove a resource (?resourceId=). */
export async function DELETE(request: Request, { params }: Ctx) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;
  const lessonId = Number((await params).id);
  const resourceId = Number(new URL(request.url).searchParams.get("resourceId"));
  const res = await queryOne<{ file_name: string | null }>(
    "SELECT file_name FROM lesson_resources WHERE id = ? AND lesson_id = ?",
    [resourceId, lessonId]
  );
  if (!res) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await execute("DELETE FROM lesson_resources WHERE id = ?", [resourceId]);
  await deleteUpload("lms", res.file_name);
  await logAudit(auth.userId, "lesson.resource_delete", "lesson", lessonId, null, { resourceId }, request);
  return NextResponse.json({ success: true });
}
