import {
  registerDeviceSchema,
  unregisterDeviceSchema,
  type RegisterDeviceResponse,
} from "@agentverse/shared";
import { execute } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/client-ip";
import { apiError, apiJson, apiPreflight, readJson } from "@/lib/api/http";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/**
 * POST /api/v1/devices — the mobile app registers its Expo push token.
 * Public (the mobile app has no sign-in). Re-registering the same token
 * refreshes it and re-activates it.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`api-devices:${ip}`, 20, 60 * 60_000)) {
    return apiError(request, 429, "rate_limited", "Too many requests. Please try again later.");
  }

  const parsed = registerDeviceSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError(request, 400, "validation_failed", parsed.error.issues[0]?.message || "Invalid device");
  }
  const d = parsed.data;

  try {
    await execute(
      `INSERT INTO app_devices (push_token, platform, app_version, device_name, is_active)
       VALUES (?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         platform = VALUES(platform),
         app_version = VALUES(app_version),
         device_name = VALUES(device_name),
         is_active = 1,
         last_seen_at = CURRENT_TIMESTAMP`,
      [d.token, d.platform, d.appVersion || null, d.deviceName || null]
    );
    return apiJson<RegisterDeviceResponse>(request, { success: true });
  } catch {
    return apiError(request, 500, "server_error", "Could not register for notifications.");
  }
}

/** DELETE /api/v1/devices — body { token }: stop notifications to this device. */
export async function DELETE(request: Request) {
  const ip = getClientIp(request);
  if (!rateLimit(`api-devices:${ip}`, 20, 60 * 60_000)) {
    return apiError(request, 429, "rate_limited", "Too many requests. Please try again later.");
  }

  const parsed = unregisterDeviceSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return apiError(request, 400, "validation_failed", "Invalid push token");
  }
  try {
    await execute("UPDATE app_devices SET is_active = 0 WHERE push_token = ?", [parsed.data.token]);
  } catch {
    // Unregistering is best effort.
  }
  return apiJson<RegisterDeviceResponse>(request, { success: true });
}
