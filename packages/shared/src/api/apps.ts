import { z } from "zod";

/**
 * App releases and notifications: push-token registration (mobile),
 * the notification feed (desktop), and version / store info for update prompts.
 * Served by /api/v1/devices, /api/v1/notifications and /api/v1/config.
 */

export const appPlatformSchema = z.enum(["android", "ios"]);
export type AppPlatform = z.infer<typeof appPlatformSchema>;

/** Expo push tokens look like ExponentPushToken[xxxx] or ExpoPushToken[xxxx]. */
export const expoPushTokenSchema = z
  .string()
  .trim()
  .max(255)
  .regex(/^Expo(nent)?PushToken\[[^\]]+\]$/, "Invalid push token");

export const registerDeviceSchema = z.object({
  token: expoPushTokenSchema,
  platform: appPlatformSchema,
  appVersion: z.string().trim().max(32).optional(),
  deviceName: z.string().trim().max(120).optional(),
});
export type RegisterDeviceRequest = z.infer<typeof registerDeviceSchema>;

export const unregisterDeviceSchema = z.object({ token: expoPushTokenSchema });
export type UnregisterDeviceRequest = z.infer<typeof unregisterDeviceSchema>;

export type RegisterDeviceResponse = { success: true };

export type NotificationAudience = "all" | "mobile" | "desktop";

/** Data sent with every push message. `path` is a website path such as "/blog/my-post". */
export type PushData = { notificationId: number; path?: string; url?: string };

export type AppNotification = {
  id: number;
  title: string;
  body: string;
  /** Website path the notification opens, e.g. "/blog/my-post". */
  path: string | null;
  /** Absolute website URL for `path` (or the home page). */
  url: string;
  sentAt: string;
};

/** GET /api/v1/notifications?after=<id>&audience=desktop */
export type NotificationsResponse = { notifications: AppNotification[] };

export type PlatformRelease = {
  /** Below this version the app must be updated before it can be used. */
  minVersion: string;
  /** Newest released version (informational "update available"). */
  latestVersion: string;
  /** Store page or download page for this platform. */
  updateUrl: string;
  /** Published and downloadable (set in Admin → Apps). The download page shows "Coming soon" otherwise. */
  available: boolean;
};

/** GET /api/v1/config */
export type AppConfigResponse = {
  android: PlatformRelease;
  ios: PlatformRelease;
  desktop: PlatformRelease;
};

/**
 * Compares dotted versions ("1.2.10" > "1.2.9"). Non-numeric parts count as 0.
 * Returns -1, 0 or 1.
 */
export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}
