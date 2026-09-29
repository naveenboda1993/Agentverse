import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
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

/** Roles that may enter the CMS. `viewer` accounts exist but cannot log in to the CMS UI. */
export const CMS_ROLES = ["admin", "editor", "author"] as const;

export type SessionUser = {
  id: number;
  name: string;
  email: string;
  role: string;
  /** Set when the user logged in with the public default password. */
  mustChangePassword?: boolean;
};

export async function createSession(user: SessionUser): Promise<void> {
  const hours = Number(process.env.AUTH_SESSION_HOURS || 24);
  const token = await new SignJWT({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.mustChangePassword ? { mcp: true } : {}),
  })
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

/**
 * Loads the live user record. Cached per request so layouts, pages and
 * handlers that all call getSessionUser() only hit the database once.
 */
const loadActiveUser = cache(async (id: number) => {
  return queryOne<{ id: number; name: string; email: string; role: string }>(
    `SELECT u.id, u.name, u.email, r.slug AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = ? AND u.is_active = 1`,
    [id]
  );
});

/**
 * Returns the signed-in user, re-checked against the database on every
 * request: deactivated or deleted users lose access immediately and role
 * changes take effect at once (the JWT alone would stay valid until expiry).
 * Fails closed — if the database cannot be reached, nobody is signed in.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  let payload: Record<string, unknown>;
  try {
    ({ payload } = await jwtVerify(token, AUTH_SECRET));
  } catch {
    return null;
  }

  // Learner (LMS) tokens carry an audience; they are never CMS sessions.
  if (payload.aud !== undefined) return null;

  const id = Number(payload.id);
  if (!Number.isInteger(id) || id <= 0) return null;

  try {
    const row = await loadActiveUser(id);
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role,
      mustChangePassword: payload.mcp === true,
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(options: { allowPasswordChangePending?: boolean } = {}) {
  const user = await getSessionUser();
  if (!user || !(CMS_ROLES as readonly string[]).includes(user.role)) {
    redirect("/admin/login");
  }
  if (user.mustChangePassword && !options.allowPasswordChangePending) {
    redirect("/admin/change-password");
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
