import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { insert, queryOne } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { requireSameOrigin } from "@/lib/admin";
import { createStudentSession } from "@/lib/student-auth";
import { studentRegisterSchema } from "@/lib/lms/validation";

export async function POST(request: Request) {
  const csrf = requireSameOrigin(request);
  if (csrf) return csrf;

  const ip = getClientIp(request);
  if (!rateLimit(`student-register:${ip}`, 5, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many sign-ups from this network. Try again later." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = studentRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Please check the form" }, { status: 400 });
  }
  const { name, email, password } = parsed.data;

  const existing = await queryOne("SELECT id FROM students WHERE email = ?", [email]);
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists. Please sign in." },
      { status: 409 }
    );
  }

  try {
    const hash = await bcrypt.hash(password, 12);
    const id = await insert("INSERT INTO students (name, email, password_hash) VALUES (?, ?, ?)", [
      name,
      email,
      hash,
    ]);
    await createStudentSession(id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not create your account. Please try again." }, { status: 500 });
  }
}
