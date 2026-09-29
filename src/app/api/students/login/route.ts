import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { execute, queryOne } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { requireSameOrigin } from "@/lib/admin";
import { createStudentSession } from "@/lib/student-auth";
import { studentLoginSchema } from "@/lib/lms/validation";

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip = getClientIp(request);
  if (!rateLimit(`student-login:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  }

  const parsed = studentLoginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });
  }

  const student = await queryOne<{ id: number; password_hash: string; is_active: number }>(
    "SELECT id, password_hash, is_active FROM students WHERE email = ?",
    [parsed.data.email]
  );
  const valid = student ? await bcrypt.compare(parsed.data.password, student.password_hash) : false;
  if (!student || !valid) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  if (!student.is_active) {
    return NextResponse.json({ error: "This account has been disabled. Please contact us." }, { status: 403 });
  }

  await createStudentSession(student.id);
  await execute("UPDATE students SET last_login_at = NOW() WHERE id = ?", [student.id]);
  return NextResponse.json({ success: true });
}
