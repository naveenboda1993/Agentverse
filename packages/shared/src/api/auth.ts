import { z } from "zod";

/**
 * Contract for /api/v1/auth/* — shared by the Next.js API, the Expo mobile app
 * and the Electron desktop app so request/response shapes cannot drift apart.
 */

/** "student" = LMS learner account, "staff" = CMS user (admin / editor / author). */
export const accountTypeSchema = z.enum(["student", "staff"]);
export type AccountType = z.infer<typeof accountTypeSchema>;

export const loginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(190),
  password: z.string().min(1).max(200),
  accountType: accountTypeSchema.default("student"),
  /** Shown in "signed-in devices" lists, e.g. "Pixel 8" or "MacBook Pro". */
  deviceName: z.string().trim().max(120).optional(),
});
export type LoginRequest = z.input<typeof loginRequestSchema>;

export const refreshRequestSchema = z.object({
  refreshToken: z.string().min(20).max(200),
});
export type RefreshRequest = z.infer<typeof refreshRequestSchema>;

export const logoutRequestSchema = z.object({
  /** The refresh token of this device. Omit when using allDevices with a Bearer token. */
  refreshToken: z.string().min(20).max(200).optional(),
  /** Sign out every device for this account (requires a valid Bearer access token). */
  allDevices: z.boolean().optional(),
});
export type LogoutRequest = z.infer<typeof logoutRequestSchema>;

export type ApiUser = {
  id: number;
  name: string;
  email: string;
  accountType: AccountType;
  /** Only for staff accounts: admin | editor | author. */
  role?: string;
};

export type TokenPair = {
  tokenType: "Bearer";
  accessToken: string;
  /** ISO 8601 timestamp. Refresh shortly before this. */
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

export type LoginResponse = TokenPair & { user: ApiUser };
export type RefreshResponse = TokenPair;
export type MeResponse = { user: ApiUser };

export type ApiErrorCode =
  | "bad_request"
  | "invalid_credentials"
  | "account_disabled"
  | "password_change_required"
  | "unauthorized"
  | "token_reused"
  | "rate_limited"
  | "not_found"
  | "validation_failed"
  | "server_error";

export type ApiError = {
  error: string;
  code: ApiErrorCode;
  /** Present with "validation_failed": field name → message. */
  fieldErrors?: Record<string, string>;
};
