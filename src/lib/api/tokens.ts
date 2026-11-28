import crypto from "crypto";
import { SignJWT, jwtVerify } from "jose";
import { execute, query, queryOne } from "@/lib/db";
import { CMS_ROLES } from "@/lib/auth";
import { siteConfig } from "@/lib/site";
import type { AccountType, ApiUser, TokenPair } from "@agentverse/shared";

/**
 * Token sessions for the mobile and desktop apps (/api/v1).
 *
 * - Access token: short-lived HS256 JWT (audience "api"), sent as
 *   `Authorization: Bearer <token>`. It can never be used as a website cookie
 *   session: CMS sessions reject any token with an audience, and learner
 *   sessions require audience "student".
 * - Refresh token: random 256-bit value, stored only as a SHA-256 hash in
 *   api_refresh_tokens. It rotates on every refresh; replaying an old one
 *   revokes the whole family (every token issued from that login).
 *
 * The website keeps using its own cookie sessions; nothing here changes them.
 */

const AUDIENCE = "api";
const ACCESS_MINUTES = Number(process.env.API_ACCESS_TOKEN_MINUTES || 15);
const REFRESH_DAYS = Number(process.env.API_REFRESH_TOKEN_DAYS || 30);

function secret(): Uint8Array {
  const s = process.env.API_JWT_SECRET || process.env.AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") {
    throw new Error("API_JWT_SECRET or AUTH_SECRET must be set in production.");
  }
  return new TextEncoder().encode(s || "insecure_dev_secret_change_me");
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function newRefreshToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export type ClientInfo = { deviceName?: string; userAgent?: string | null; ip?: string };

async function signAccessToken(
  accountType: AccountType,
  subjectId: number,
  familyId: string
): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + ACCESS_MINUTES * 60_000);
  const token = await new SignJWT({ typ: accountType, fam: familyId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(siteConfig.url)
    .setAudience(AUDIENCE)
    .setSubject(String(subjectId))
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(secret());
  return { token, expiresAt };
}

async function storeRefreshToken(
  familyId: string,
  accountType: AccountType,
  subjectId: number,
  client: ClientInfo
): Promise<{ token: string; expiresAt: Date }> {
  const token = newRefreshToken();
  const expiresAt = new Date(Date.now() + REFRESH_DAYS * 86_400_000);
  await execute(
    `INSERT INTO api_refresh_tokens
       (family_id, subject_type, subject_id, token_hash, device_name, user_agent, ip_address, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      familyId,
      accountType,
      subjectId,
      sha256(token),
      client.deviceName || null,
      client.userAgent ? client.userAgent.slice(0, 255) : null,
      client.ip ? client.ip.slice(0, 64) : null,
      expiresAt,
    ]
  );
  return { token, expiresAt };
}

async function tokenPair(
  familyId: string,
  accountType: AccountType,
  subjectId: number,
  client: ClientInfo
): Promise<TokenPair> {
  const access = await signAccessToken(accountType, subjectId, familyId);
  const refresh = await storeRefreshToken(familyId, accountType, subjectId, client);
  return {
    tokenType: "Bearer",
    accessToken: access.token,
    accessTokenExpiresAt: access.expiresAt.toISOString(),
    refreshToken: refresh.token,
    refreshTokenExpiresAt: refresh.expiresAt.toISOString(),
  };
}

/** Starts a new token family (one per login / device). */
export async function issueTokens(
  accountType: AccountType,
  subjectId: number,
  client: ClientInfo
): Promise<TokenPair> {
  return tokenPair(crypto.randomUUID(), accountType, subjectId, client);
}

type RefreshRow = {
  id: number;
  family_id: string;
  subject_type: AccountType;
  subject_id: number;
  device_name: string | null;
  expires_at: Date;
  replaced_at: Date | null;
  revoked_at: Date | null;
};

export type RotateResult =
  | { ok: true; tokens: TokenPair; user: ApiUser }
  | { ok: false; reason: "invalid" | "reused" };

/** Exchanges a refresh token for a new pair. The old token stops working. */
export async function rotateRefreshToken(
  refreshToken: string,
  client: ClientInfo
): Promise<RotateResult> {
  const row = await queryOne<RefreshRow>(
    `SELECT id, family_id, subject_type, subject_id, device_name, expires_at, replaced_at, revoked_at
     FROM api_refresh_tokens WHERE token_hash = ?`,
    [sha256(refreshToken)]
  );
  if (!row) return { ok: false, reason: "invalid" };

  const now = new Date();
  if (row.replaced_at) {
    // An already-rotated token came back: assume it was stolen and end the session everywhere.
    await revokeFamily(row.family_id);
    return { ok: false, reason: "reused" };
  }
  if (row.revoked_at || new Date(row.expires_at) <= now) return { ok: false, reason: "invalid" };

  const user = await loadApiUser(row.subject_type, row.subject_id);
  if (!user) {
    await revokeFamily(row.family_id);
    return { ok: false, reason: "invalid" };
  }

  // Claim the token atomically so two parallel refreshes can't both succeed.
  const claimed = await execute(
    `UPDATE api_refresh_tokens SET replaced_at = ?, last_used_at = ?
     WHERE id = ? AND replaced_at IS NULL AND revoked_at IS NULL`,
    [now, now, row.id]
  );
  if (claimed.affectedRows !== 1) {
    await revokeFamily(row.family_id);
    return { ok: false, reason: "reused" };
  }

  const tokens = await tokenPair(row.family_id, row.subject_type, row.subject_id, {
    ...client,
    deviceName: client.deviceName || row.device_name || undefined,
  });
  return { ok: true, tokens, user };
}

export async function revokeFamily(familyId: string): Promise<void> {
  await execute(
    "UPDATE api_refresh_tokens SET revoked_at = ? WHERE family_id = ? AND revoked_at IS NULL",
    [new Date(), familyId]
  );
}

/** Revokes the family a refresh token belongs to. Unknown tokens are ignored. */
export async function revokeByRefreshToken(refreshToken: string): Promise<void> {
  const row = await queryOne<{ family_id: string }>(
    "SELECT family_id FROM api_refresh_tokens WHERE token_hash = ?",
    [sha256(refreshToken)]
  );
  if (row) await revokeFamily(row.family_id);
}

/** Signs the account out on every device. */
export async function revokeAllForSubject(accountType: AccountType, subjectId: number): Promise<void> {
  await execute(
    `UPDATE api_refresh_tokens SET revoked_at = ?
     WHERE subject_type = ? AND subject_id = ? AND revoked_at IS NULL`,
    [new Date(), accountType, subjectId]
  );
}

/** Loads an active account in the API's shape, or null if missing / disabled / not allowed. */
export async function loadApiUser(accountType: AccountType, id: number): Promise<ApiUser | null> {
  if (accountType === "student") {
    const row = await queryOne<{ id: number; name: string; email: string }>(
      "SELECT id, name, email FROM students WHERE id = ? AND is_active = 1",
      [id]
    );
    return row ? { ...row, accountType } : null;
  }
  const row = await queryOne<{ id: number; name: string; email: string; role: string }>(
    `SELECT u.id, u.name, u.email, r.slug AS role
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE u.id = ? AND u.is_active = 1`,
    [id]
  );
  if (!row || !(CMS_ROLES as readonly string[]).includes(row.role)) return null;
  return { ...row, accountType };
}

export type AuthedRequest = { user: ApiUser; familyId: string };

/**
 * Reads `Authorization: Bearer <access token>`. Re-checks the database on every
 * call, so a disabled account or a signed-out device loses access immediately
 * instead of when the access token expires. Fails closed.
 */
export async function authenticate(request: Request): Promise<AuthedRequest | null> {
  const header = request.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return null;

  let payload: Record<string, unknown>;
  try {
    ({ payload } = await jwtVerify(match[1].trim(), secret(), {
      audience: AUDIENCE,
      issuer: siteConfig.url,
    }));
  } catch {
    return null;
  }

  const accountType = payload.typ;
  const familyId = payload.fam;
  const id = Number(payload.sub);
  if (
    (accountType !== "student" && accountType !== "staff") ||
    typeof familyId !== "string" ||
    !Number.isInteger(id) ||
    id <= 0
  ) {
    return null;
  }

  try {
    const live = await query<{ id: number }>(
      `SELECT id FROM api_refresh_tokens
       WHERE family_id = ? AND revoked_at IS NULL AND expires_at > ? LIMIT 1`,
      [familyId, new Date()]
    );
    if (!live.length) return null;
    const user = await loadApiUser(accountType, id);
    return user ? { user, familyId } : null;
  } catch {
    return null;
  }
}
