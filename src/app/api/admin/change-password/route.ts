import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { execute, queryOne } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";

export async function POST(request: Request) {
  const auth = await requireApiAdmin(ROLES.all);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { currentPassword, newPassword } = (body || {}) as Record<string, string>;

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "Current and new passwords are required" }, { status: 400 });
  }
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "New password must be at least 8 characters" }, { status: 400 });
  }
  if (newPassword.length > 200) {
    return NextResponse.json({ error: "New password is too long" }, { status: 400 });
  }

  const user = await queryOne<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE id = ?",
    [auth.userId]
  );
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const valid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Current password is incorrect" }, { status: 401 });
  }

  const hash = await bcrypt.hash(newPassword, 12);
  await execute("UPDATE users SET password_hash = ? WHERE id = ?", [hash, auth.userId]);
  await logAudit(auth.userId, "user.password_change", "user", auth.userId, null, null, request);

  return NextResponse.json({ success: true });
}
