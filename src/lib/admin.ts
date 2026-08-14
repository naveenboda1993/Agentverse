import { getSessionUser } from "./auth";
import { NextResponse } from "next/server";
import { insert } from "./db";

export type AdminContext = {
  userId: number;
  name: string;
  email: string;
  role: string;
};

export const ROLES = {
  all: ["admin", "editor", "author", "viewer"],
  content: ["admin", "editor", "author"],
  sales: ["admin", "editor"],
  admin: ["admin"],
} as const;

export async function requireApiAdmin(
  roles: readonly string[] = ROLES.all
): Promise<AdminContext | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!roles.includes(user.role)) {
    return NextResponse.json({ error: "You do not have permission to do that" }, { status: 403 });
  }
  return { userId: user.id, name: user.name, email: user.email, role: user.role };
}

export async function logAudit(
  userId: number,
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
        request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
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
