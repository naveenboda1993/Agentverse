import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireApiAdmin } from "@/lib/admin";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth instanceof NextResponse) return auth;
  if (auth.role !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }

  const logs = await query(
    `SELECT a.*, u.name AS user_name
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.id DESC LIMIT 300`
  );
  return NextResponse.json({ logs });
}
