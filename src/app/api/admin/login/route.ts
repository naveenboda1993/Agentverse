import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { loginSchema } from "@/lib/validation";
import { queryOne, execute } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { DEFAULT_ADMIN_PASSWORD } from "@/lib/default-admin";

export async function POST(request: Request) {
  const ip = getClientIp(request);

  if (!rateLimit(`login:${ip}`, 5, 60000)) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 400 });
  }

  const user = await queryOne<{
    id: number;
    name: string;
    email: string;
    password_hash: string;
    role: string;
    is_active: number;
  }>(
    `SELECT u.id, u.name, u.email, u.password_hash, u.is_active, r.slug AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?`,
    [parsed.data.email.toLowerCase()]
  );

  if (!user || !user.is_active) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const valid = await bcrypt.compare(parsed.data.password, user.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  // The seeded default password is public, so a session created with it is
  // restricted to the change-password screen until a new password is set.
  const mustChangePassword = parsed.data.password === DEFAULT_ADMIN_PASSWORD;

  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    mustChangePassword,
  });
  await execute("UPDATE users SET last_login_at = NOW() WHERE id = ?", [user.id]);

  return NextResponse.json({
    success: true,
    mustChangePassword,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
