import { NextResponse } from "next/server";
import { query, execute } from "@/lib/db";
import type { SqlParams } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

const statuses = ["new", "contacted", "in_progress", "converted", "closed"];

export async function GET(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const q = url.searchParams.get("q")?.trim();

  let sql = `SELECT * FROM contact_submissions`;
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (status && status !== "all") {
    conditions.push("status = ?");
    params.push(status);
  }
  if (q) {
    conditions.push("(name LIKE ? OR email LIKE ? OR company LIKE ?)");
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (conditions.length) sql += ` WHERE ${conditions.join(" AND ")}`;
  sql += ` ORDER BY created_at DESC LIMIT 200`;

  const leads = await query(sql, params as SqlParams);
  return NextResponse.json({ leads });
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  const status = url.searchParams.get("status");
  if (!id || !status || !statuses.includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  await execute("UPDATE contact_submissions SET status = ? WHERE id = ?", [status, id]);
  await logAudit(
    auth.userId,
    "lead.update_status",
    "contact_submission",
    id,
    null,
    { status },
    request
  );
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request) {
  const auth = await requireApiAdmin(ROLES.sales);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const id = Number(url.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await execute("DELETE FROM contact_submissions WHERE id = ?", [id]);
  await logAudit(auth.userId, "lead.delete", "contact_submission", id, null, null, request);
  return NextResponse.json({ success: true });
}
