import { NextResponse } from "next/server";
import { query, execute } from "@/lib/db";
import { requireApiAdmin, ROLES } from "@/lib/admin";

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

  await execute("DELETE FROM career_applications WHERE id = ?", [id]);
  return NextResponse.json({ success: true });
}
