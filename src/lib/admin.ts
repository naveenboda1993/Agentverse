import { getSessionUser } from "./auth";
import { NextResponse } from "next/server";
import { insert } from "./db";
import { siteConfig } from "./site";
import { getClientIp } from "./client-ip";

export type AdminContext = {
  userId: number;
  name: string;
  email: string;
  role: string;
};

/**
 * Checks that the Origin or Referer header matches the site URL.
 * Returns null if valid, or a 403 NextResponse if the origin is suspicious.
 */
export function requireSameOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");

  // If no origin/referer on a mutation, allow (server-to-server, Postman, etc.)
  if (!origin && !referer) return null;

  const allowedHost = new URL(siteConfig.url).host;
  const source = origin || referer || "";
  try {
    const sourceHost = new URL(source).host;
    if (sourceHost === allowedHost || sourceHost === host) return null;
  } catch {
    // Malformed URL — block it
  }

  return NextResponse.json({ error: "Request origin not allowed" }, { status: 403 });
}

export const ROLES = {
  all: ["admin", "editor", "author", "viewer"],
  content: ["admin", "editor", "author"],
  sales: ["admin", "editor"],
  admin: ["admin"],
} as const;

export async function requireApiAdmin(
  roles: readonly string[] = ROLES.all,
  options: { allowPasswordChangePending?: boolean } = {}
): Promise<AdminContext | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.mustChangePassword && !options.allowPasswordChangePending) {
    return NextResponse.json(
      { error: "You must change the default password before making changes" },
      { status: 403 }
    );
  }
  if (!roles.includes(user.role)) {
    return NextResponse.json({ error: "You do not have permission to do that" }, { status: 403 });
  }
  return { userId: user.id, name: user.name, email: user.email, role: user.role };
}

export async function logAudit(
  userId: number | null,
  action: string,
  entityType?: string,
  entityId?: number | null,
  oldValue?: unknown,
  newValue?: unknown,
  request?: Request
) {
  try {
    await insert(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_value, new_value, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        action,
        entityType || null,
        entityId || null,
        oldValue !== undefined ? JSON.stringify(oldValue) : null,
        newValue !== undefined ? JSON.stringify(newValue) : null,
        request ? getClientIp(request) : null,
        request?.headers.get("user-agent")?.slice(0, 255) || null,
      ]
    );
  } catch {
    // Audit logging must never break the primary operation.
  }
}

export async function upsertSeoMetadata(
  entityType: string,
  entityId: number,
  seoTitle?: string | null,
  metaDescription?: string | null
): Promise<void> {
  await insert(
    `INSERT INTO seo_metadata (entity_type, entity_id, seo_title, meta_description)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       seo_title = VALUES(seo_title),
       meta_description = VALUES(meta_description)`,
    [entityType, entityId, seoTitle || null, metaDescription || null]
  );
}
