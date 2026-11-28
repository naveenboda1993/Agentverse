import { logoutRequestSchema } from "@agentverse/shared";
import { apiError, apiJson, apiPreflight, readJson } from "@/lib/api/http";
import {
  authenticate,
  revokeAllForSubject,
  revokeByRefreshToken,
  revokeFamily,
} from "@/lib/api/tokens";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/**
 * POST /api/v1/auth/logout
 * - { refreshToken }            → signs out this device
 * - { allDevices: true } + Bearer → signs the account out everywhere
 * - Bearer only                  → signs out the device the access token belongs to
 */
export async function POST(request: Request) {
  const parsed = logoutRequestSchema.safeParse((await readJson(request)) ?? {});
  if (!parsed.success) {
    return apiError(request, 400, "bad_request", "Invalid request.");
  }
  const { refreshToken, allDevices } = parsed.data;

  if (allDevices) {
    const auth = await authenticate(request);
    if (!auth) return apiError(request, 401, "unauthorized", "Please sign in again.");
    await revokeAllForSubject(auth.user.accountType, auth.user.id);
    return apiJson(request, { success: true });
  }

  if (refreshToken) {
    await revokeByRefreshToken(refreshToken);
    return apiJson(request, { success: true });
  }

  const auth = await authenticate(request);
  if (auth) await revokeFamily(auth.familyId);
  // Logout is idempotent: an already-ended session is still a success.
  return apiJson(request, { success: true });
}
