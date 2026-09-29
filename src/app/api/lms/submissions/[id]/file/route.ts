import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { getStudent } from "@/lib/student-auth";
import { getSessionUser } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

/** Assignment file download: the learner who submitted it, or admins/editors. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const sub = await queryOne<{ student_id: number; file_name: string | null; original_file_name: string | null }>(
    "SELECT student_id, file_name, original_file_name FROM assignment_submissions WHERE id = ?",
    [id]
  );
  if (!sub?.file_name) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const admin = await getSessionUser();
  const isStaff = !!admin && ["admin", "editor"].includes(admin.role);
  const student = isStaff ? null : await getStudent();
  if (!isStaff && student?.id !== sub.student_id) {
    return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  }

  const upload = await readUpload("submissions", sub.file_name);
  if (!upload) return NextResponse.json({ error: "File missing" }, { status: 404 });

  const ext = sub.file_name.split(".").pop();
  const base = (sub.original_file_name || "submission").replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9._-]+/g, "-").slice(0, 80);
  return new Response(new Uint8Array(upload.data), {
    headers: {
      "Content-Type": upload.mime,
      "Content-Length": String(upload.data.length),
      "Content-Disposition": `attachment; filename="${base || "submission"}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
