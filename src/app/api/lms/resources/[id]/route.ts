import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { getStudent } from "@/lib/student-auth";
import { getSessionUser } from "@/lib/auth";
import { getEnrollment } from "@/lib/lms/queries";
import { readUpload } from "@/lib/storage";

/** Download a lesson resource: enrolled learners (or anyone for preview lessons) and CMS users. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const res = await queryOne<{
    title: string;
    file_name: string | null;
    external_url: string | null;
    course_id: number;
    is_preview: number;
    course_status: string;
  }>(
    `SELECT r.title, r.file_name, r.external_url, l.course_id, l.is_preview, c.status AS course_status
     FROM lesson_resources r
     JOIN course_lessons l ON l.id = r.lesson_id
     JOIN courses c ON c.id = l.course_id
     WHERE r.id = ?`,
    [id]
  );
  if (!res) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const admin = await getSessionUser();
  let allowed = !!admin;
  if (!allowed && res.course_status === "published") {
    if (res.is_preview) allowed = true;
    else {
      const student = await getStudent();
      allowed = !!student && !!(await getEnrollment(student.id, res.course_id));
    }
  }
  if (!allowed) return NextResponse.json({ error: "Enroll in this course to download" }, { status: 403 });

  if (res.external_url) return NextResponse.redirect(res.external_url);

  const upload = res.file_name ? await readUpload("lms", res.file_name) : null;
  if (!upload) return NextResponse.json({ error: "File missing" }, { status: 404 });

  const ext = res.file_name!.split(".").pop();
  const safeTitle = res.title.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "resource";
  return new Response(new Uint8Array(upload.data), {
    headers: {
      "Content-Type": upload.mime,
      "Content-Length": String(upload.data.length),
      "Content-Disposition": `attachment; filename="${safeTitle}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
