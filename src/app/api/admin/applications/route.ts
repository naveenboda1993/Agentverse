import { NextResponse } from "next/server";
import { query, queryOne, execute } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import { deleteUpload, uploadNameFromUrl } from "@/lib/storage";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const applications = await query<Record<string, unknown>>(
    `SELECT a.*, j.title AS job_title
     FROM career_applications a LEFT JOIN career_jobs j ON j.id = a.job_id
     ORDER BY a.id DESC LIMIT 200`
  );
  return NextResponse.json({ applications });
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const status = url.searchParams.get("status");
  const allowed = ["new", "reviewing", "interviewing", "offered", "rejected"];
  if (!id || !status || !allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  await execute("UPDATE career_applications SET status = ? WHERE id = ?", [status, id]);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const app = await queryOne<{ resume_path: string | null }>(
    "SELECT resume_path FROM career_applications WHERE id = ?",
    [id]
  );
  await execute("DELETE FROM career_applications WHERE id = ?", [id]);
  // Personal data: remove the resume file along with the application.
  await deleteUpload("resumes", uploadNameFromUrl(app?.resume_path));
  await logAudit(auth.userId, "application.delete", "career_application", id, null, null, request);
  return NextResponse.json({ success: true });
}
