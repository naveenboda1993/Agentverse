import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "@/lib/auth";

/** Roles that may use video.agentverseai.in. Admins can too, for testing. */
export const VIDEO_ROLES = ["video", "admin"] as const;

/**
 * Returns the signed-in video user, or a 401/403 response (with the given CORS headers).
 * Uses the normal AgentVerse session cookie, re-checked against the database.
 */
export async function requireVideoUser(
  headers: Record<string, string>
): Promise<SessionUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401, headers });
  }
  if (!(VIDEO_ROLES as readonly string[]).includes(user.role)) {
    return NextResponse.json({ error: "Your account does not have video access" }, { status: 403, headers });
  }
  if (user.mustChangePassword) {
    return NextResponse.json({ error: "Please change your password first" }, { status: 403, headers });
  }
  return user;
}

export function videoAppUrl(): string {
  return (process.env.NEXT_PUBLIC_VIDEO_APP_URL || "https://video.agentverseai.in").replace(/\/+$/, "");
}
