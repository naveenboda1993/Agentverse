import bcrypt from "bcryptjs";
import { loginRequestSchema, type LoginResponse } from "@agentverse/shared";
import { execute, queryOne } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { DEFAULT_ADMIN_PASSWORD } from "@/lib/default-admin";
import { apiError, apiJson, apiPreflight, readJson } from "@/lib/api/http";
import { issueTokens, loadApiUser } from "@/lib/api/tokens";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** POST /api/v1/auth/login — email + password → access + refresh tokens. */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`api-login:${ip}`, 10, 60_000)) {
    return apiError(request, 429, "rate_limited", "Too many attempts. Please wait a minute.");
  }

  const parsed = loginRequestSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError(request, 400, "bad_request", "Enter a valid email and password.");
  }
  const { email, password, accountType, deviceName } = parsed.data;

  // Also limit per account so one email can't be brute-forced from many IPs.
  if (!rateLimit(`api-login-account:${accountType}:${email}`, 10, 15 * 60_000)) {
    return apiError(request, 429, "rate_limited", "Too many attempts. Please try again later.");
  }

  const table = accountType === "student" ? "students" : "users";
  const account = await queryOne<{ id: number; password_hash: string; is_active: number }>(
    `SELECT id, password_hash, is_active FROM ${table} WHERE email = ?`,
    [email]
  );
  const valid = account ? await bcrypt.compare(password, account.password_hash) : false;
  if (!account || !valid) {
    return apiError(request, 401, "invalid_credentials", "Invalid email or password.");
  }
  if (!account.is_active) {
    return apiError(request, 403, "account_disabled", "This account has been disabled.");
  }
  // The seeded default staff password is public: make them change it on the website first.
  if (accountType === "staff" && password === DEFAULT_ADMIN_PASSWORD) {
    return apiError(
      request,
      403,
      "password_change_required",
      "Please sign in on the website and change your password first."
    );
  }

  const user = await loadApiUser(accountType, account.id);
  if (!user) {
    // e.g. a staff account with the "viewer" role, which has no app access.
    return apiError(request, 403, "account_disabled", "This account cannot use the app.");
  }

  const tokens = await issueTokens(accountType, account.id, {
    deviceName,
    userAgent: request.headers.get("user-agent"),
    ip,
  });
  await execute(`UPDATE ${table} SET last_login_at = NOW() WHERE id = ?`, [account.id]);

  return apiJson<LoginResponse>(request, { ...tokens, user });
}
