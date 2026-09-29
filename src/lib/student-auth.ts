import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { queryOne } from "./db";

/**
 * Learner (student) sessions for the LMS. Deliberately separate from CMS
 * sessions: different cookie, and tokens carry audience "student" so a
 * student token can never be accepted as an admin session or vice versa.
 */
const COOKIE_NAME = "av_student";
const AUDIENCE = "student";

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production.");
  }
  return new TextEncoder().encode(s || "insecure_dev_secret_change_me");
}

export type StudentUser = { id: number; name: string; email: string };

export async function createStudentSession(studentId: number): Promise<void> {
  const days = Number(process.env.STUDENT_SESSION_DAYS || 30);
  const token = await new SignJWT({ sid: studentId })
    .setProtectedHeader({ alg: "HS256" })
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secret());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: days * 86400,
  });
}

export async function destroyStudentSession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

const loadStudent = cache(async (id: number) =>
  queryOne<StudentUser>(
    "SELECT id, name, email FROM students WHERE id = ? AND is_active = 1",
    [id]
  )
);

/** The signed-in learner, re-checked against the database (fails closed). */
export async function getStudent(): Promise<StudentUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: AUDIENCE });
    const id = Number(payload.sid);
    if (!Number.isInteger(id) || id <= 0) return null;
    return await loadStudent(id);
  } catch {
    return null;
  }
}

/** For pages: redirect to /login (then back) when not signed in. */
export async function requireStudent(nextPath: string): Promise<StudentUser> {
  const student = await getStudent();
  if (!student) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return student;
}

/** Only allow same-site relative redirects after login. */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
