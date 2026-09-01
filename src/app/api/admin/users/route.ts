import { NextResponse } from "next/server";
import { query, execute, insert } from "@/lib/db";
import { requireApiAdmin, logAudit, ROLES } from "@/lib/admin";
import bcrypt from "bcryptjs";
import { createUserSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;

  const users = await query(
    `SELECT u.id, u.name, u.email, u.is_active, u.last_login_at, u.created_at, r.slug AS role
     FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.id ASC`
  );
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed" },
      { status: 400 }
    );
  }
  const data = parsed.data;

  const roleRow = await query<{ id: number }>("SELECT id FROM roles WHERE slug = ?", [data.role]);
  if (!roleRow.length) return NextResponse.json({ error: "Invalid role" }, { status: 400 });

  const hash = await bcrypt.hash(data.password || "changeme123", 12);
  try {
    const id = await insert(
      "INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)",
      [roleRow[0].id, data.name, data.email.toLowerCase(), hash]
    );
    await logAudit(
      auth.userId,
      "user.create",
      "user",
      id,
      null,
      { email: data.email, name: data.name },
      request
    );
    return NextResponse.json({ success: true, id });
  } catch {
    return NextResponse.json({ error: "A user with this email already exists" }, { status: 409 });
  }
}

export async function PUT(request: Request) {
  const auth = await requireApiAdmin(ROLES.admin);
  if (auth instanceof NextResponse) return auth;

  const url = new URL(request.url);
  const targetId = Number(url.searchParams.get("id"));
  if (!Number.isInteger(targetId) || targetId < 1) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));

  const ALLOWED_COLUMNS: Record<string, string> = {
    is_active: "is_active",
    name: "name",
    role: "role_id",
  };

  const updates: string[] = [];
  const params: (string | number)[] = [];

  if (body.is_active !== undefined && body.is_active !== null) {
    const active = Number(body.is_active) === 1;
    if (targetId === auth.userId && !active) {
      return NextResponse.json({ error: "You cannot disable your own account" }, { status: 400 });
    }
    updates.push("is_active = ?");
    params.push(active ? 1 : 0);
  }

  if (typeof body.name === "string" && body.name.trim()) {
    updates.push("name = ?");
    params.push(body.name.trim().slice(0, 120));
  }

  if (body.role && typeof body.role === "string") {
    if (targetId === auth.userId) {
      return NextResponse.json({ error: "You cannot change your own role" }, { status: 400 });
    }
    const roleRow = await query<{ id: number }>("SELECT id FROM roles WHERE slug = ?", [body.role]);
    if (!roleRow.length) return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    updates.push("role_id = ?");
    params.push(roleRow[0].id);
  }

  if (!updates.length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  params.push(targetId);
  await execute(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, params);
  await logAudit(auth.userId, "user.update", "user", targetId, null, { id: targetId }, request);
  return NextResponse.json({ success: true });
}
