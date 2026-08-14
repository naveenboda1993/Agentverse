import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { queryOne } from "./db";
import type { User } from "@/types";

const COOKIE_NAME = "av_session";

function getAuthSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production. Generate one with: openssl rand -base64 32");
  }
  if (process.env.NODE_ENV === "production" && secret && secret.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters long in production.");
  }
  return new TextEncoder().encode(secret || "insecure_dev_secret_change_me");
}

const AUTH_SECRET = getAuthSecret();

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: string;
};

export async function createSession(user: SessionUser): Promise<void> {
  const hours = Number(process.env.AUTH_SESSION_HOURS || 24);
  const token = await new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${hours}h`)
    .sign(AUTH_SECRET);

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: hours * 3600,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, AUTH_SECRET);
    return {
      id: payload.id as number,
      name: payload.name as string,
      email: payload.email as string,
      role: payload.role as string,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || (user.role !== "admin" && user.role !== "editor" && user.role !== "author")) {
    redirect("/admin/login");
  }
  return user;
}

export async function requireEditor() {
  const user = await requireAdmin();
  if (user.role === "author") {
    redirect("/admin");
  }
  return user;
}

export async function loadUserFromDb(id: number): Promise<User | null> {
  return queryOne<User>(
    `SELECT u.id, u.name, u.email, r.slug AS role, u.is_active, u.created_at
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = ? AND u.is_active = 1`,
    [id]
  );
}
