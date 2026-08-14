import { NextResponse } from "next/server";
import { jobSchema } from "@/lib/validation";
import { query, execute, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const jobs = await query<Record<string, unknown>>(
    `SELECT j.*, (SELECT COUNT(*) FROM career_applications a WHERE a.job_id = j.id) AS applications
     FROM career_jobs j ORDER BY j.id DESC`
  );
  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = jobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const id = await insert(
    `INSERT INTO career_jobs
     (title, department, location, employment_type, experience, skills, description, responsibilities, requirements, application_deadline, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      data.department || null,
      data.location || null,
      data.employment_type || null,
      data.experience || null,
      data.skills || null,
      data.description || null,
      data.responsibilities || null,
      data.requirements || null,
      data.application_deadline || null,
      data.is_active ?? 1,
    ]
  );
  await logAudit(auth.userId, "job.create", "career_job", id, null, { title: data.title }, request);
  return NextResponse.json({ success: true, id });
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = jobSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  await execute(
    `UPDATE career_jobs SET
       title = ?, department = ?, location = ?, employment_type = ?, experience = ?,
       skills = ?, description = ?, responsibilities = ?, requirements = ?,
       application_deadline = ?, is_active = ?
     WHERE id = ?`,
    [
      data.title,
      data.department || null,
      data.location || null,
      data.employment_type || null,
      data.experience || null,
      data.skills || null,
      data.description || null,
      data.responsibilities || null,
      data.requirements || null,
      data.application_deadline || null,
      data.is_active ?? 1,
      id,
    ]
  );
  await logAudit(auth.userId, "job.update", "career_job", id, null, { title: data.title }, request);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.content);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await execute("DELETE FROM career_jobs WHERE id = ?", [id]);
  await logAudit(auth.userId, "job.delete", "career_job", id, null, null, request);
  return NextResponse.json({ success: true });
}
