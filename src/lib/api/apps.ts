import type {
  AppConfigResponse,
  AppNotification,
  NotificationAudience,
  PlatformRelease,
  PushData,
} from "@agentverse/shared";
import { execute, query } from "@/lib/db";
import { siteConfig } from "@/lib/site";

/**
 * Server side of app notifications and releases.
 *
 * Mobile push goes through Expo's push service, which delivers to both
 * Firebase (Android) and APNs (iOS) — https://docs.expo.dev/push-notifications/sending-notifications/
 * Desktop apps poll GET /api/v1/notifications and show native notifications.
 */

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";
const BATCH_SIZE = 100; // Expo's per-request limit

// ---------------------------------------------------------------------------
// Release config
// ---------------------------------------------------------------------------

export const CONFIG_KEYS = [
  "android_min_version",
  "android_latest_version",
  "android_update_url",
  "android_available",
  "ios_min_version",
  "ios_latest_version",
  "ios_update_url",
  "ios_available",
  "desktop_min_version",
  "desktop_latest_version",
  "desktop_update_url",
  "desktop_available",
] as const;
export type ConfigKey = (typeof CONFIG_KEYS)[number];

const DEFAULTS: Record<ConfigKey, string> = {
  android_min_version: "1.0.0",
  android_latest_version: "1.0.0",
  android_update_url: "https://play.google.com/store/apps/details?id=in.agentverseai.app",
  android_available: "0",
  ios_min_version: "1.0.0",
  ios_latest_version: "1.0.0",
  ios_update_url: "https://apps.apple.com/app/agentverse",
  ios_available: "0",
  desktop_min_version: "1.0.0",
  desktop_latest_version: "1.0.0",
  desktop_update_url: `${siteConfig.url}/downloads/desktop`,
  desktop_available: "0",
};

function isMissingTable(err: unknown): boolean {
  return (err as { code?: string })?.code === "ER_NO_SUCH_TABLE";
}

export async function getConfigValues(): Promise<Record<ConfigKey, string>> {
  const values = { ...DEFAULTS };
  try {
    const rows = await query<{ config_key: string; config_value: string }>(
      "SELECT config_key, config_value FROM app_config"
    );
    for (const row of rows) {
      if ((CONFIG_KEYS as readonly string[]).includes(row.config_key) && row.config_value) {
        values[row.config_key as ConfigKey] = row.config_value;
      }
    }
  } catch (err) {
    // database/mobile_push_releases.sql not applied yet: use the defaults.
    if (!isMissingTable(err)) throw err;
  }
  return values;
}

export async function saveConfigValues(values: Partial<Record<ConfigKey, string>>): Promise<void> {
  for (const key of CONFIG_KEYS) {
    const value = values[key];
    if (value === undefined) continue;
    await execute(
      `INSERT INTO app_config (config_key, config_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)`,
      [key, value]
    );
  }
}

export async function getAppConfig(): Promise<AppConfigResponse> {
  const v = await getConfigValues();
  const release = (p: "android" | "ios" | "desktop"): PlatformRelease => ({
    minVersion: v[`${p}_min_version`],
    latestVersion: v[`${p}_latest_version`],
    updateUrl: v[`${p}_update_url`],
    available: v[`${p}_available`] === "1",
  });
  return { android: release("android"), ios: release("ios"), desktop: release("desktop") };
}

// ---------------------------------------------------------------------------
// Notification feed (desktop)
// ---------------------------------------------------------------------------

type NotificationRow = {
  id: number;
  title: string;
  body: string;
  link_path: string | null;
  sent_at: Date | string | null;
  created_at: Date | string;
};

function toIso(value: Date | string | null): string {
  if (!value) return new Date().toISOString();
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function notificationUrl(path: string | null): string {
  return new URL(path || "/", siteConfig.url).toString();
}

export async function getNotificationFeed(
  afterId: number,
  audience: "mobile" | "desktop",
  limit = 10
): Promise<AppNotification[]> {
  try {
    const rows = await query<NotificationRow>(
      `SELECT id, title, body, link_path, sent_at, created_at
         FROM app_notifications
        WHERE status = 'sent' AND audience IN ('all', ?) AND id > ?
        ORDER BY id DESC
        LIMIT ${Math.max(1, Math.min(50, Math.floor(limit)))}`,
      [audience, afterId]
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      path: r.link_path,
      url: notificationUrl(r.link_path),
      sentAt: toIso(r.sent_at ?? r.created_at),
    }));
  } catch (err) {
    if (isMissingTable(err)) return [];
    throw err;
  }
}

// ---------------------------------------------------------------------------
// Sending (Expo push for mobile; desktop reads the feed)
// ---------------------------------------------------------------------------

type ExpoTicket =
  | { status: "ok"; id: string }
  | { status: "error"; message: string; details?: { error?: string } };

export type SendResult = { sent: number; failed: number; error?: string };

async function sendExpoBatch(
  tokens: string[],
  message: { title: string; body: string; data: PushData }
): Promise<{ sent: number; failed: number; invalid: string[] }> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate",
    "Content-Type": "application/json",
  };
  // Required only if "Enhanced push security" is turned on in the Expo dashboard.
  if (process.env.EXPO_ACCESS_TOKEN) headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;

  const res = await fetch(EXPO_PUSH_URL, {
    method: "POST",
    headers,
    body: JSON.stringify(
      tokens.map((to) => ({
        to,
        title: message.title,
        body: message.body,
        data: message.data,
        sound: "default",
        channelId: "default",
        priority: "high",
      }))
    ),
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Expo push service returned ${res.status}${text ? `: ${text.slice(0, 120)}` : ""}`);
  }

  const json = (await res.json()) as { data?: ExpoTicket[] };
  const tickets = json.data ?? [];
  let sent = 0;
  let failed = 0;
  const invalid: string[] = [];
  tickets.forEach((ticket, i) => {
    if (ticket.status === "ok") {
      sent++;
    } else {
      failed++;
      if (ticket.details?.error === "DeviceNotRegistered") invalid.push(tokens[i]);
    }
  });
  // Fewer tickets than tokens should not happen; count the rest as failed.
  failed += Math.max(0, tokens.length - tickets.length);
  return { sent, failed, invalid };
}

export async function sendPushToDevices(
  notificationId: number,
  title: string,
  body: string,
  path: string | null
): Promise<SendResult> {
  const devices = await query<{ push_token: string }>(
    "SELECT push_token FROM app_devices WHERE is_active = 1 ORDER BY id"
  );
  const tokens = devices.map((d) => d.push_token);
  const data: PushData = {
    notificationId,
    ...(path ? { path } : {}),
    url: notificationUrl(path),
  };

  let sent = 0;
  let failed = 0;
  let error: string | undefined;
  const invalid: string[] = [];

  for (let i = 0; i < tokens.length; i += BATCH_SIZE) {
    const batch = tokens.slice(i, i + BATCH_SIZE);
    try {
      const result = await sendExpoBatch(batch, { title, body, data });
      sent += result.sent;
      failed += result.failed;
      invalid.push(...result.invalid);
    } catch (err) {
      failed += batch.length;
      error = err instanceof Error ? err.message : String(err);
    }
  }

  // Uninstalled apps: stop sending to them.
  for (let i = 0; i < invalid.length; i += 500) {
    const chunk = invalid.slice(i, i + 500);
    await execute(
      `UPDATE app_devices SET is_active = 0 WHERE push_token IN (${chunk.map(() => "?").join(",")})`,
      chunk
    );
  }

  return { sent, failed, error };
}

/** Creates the notification, delivers it, and records the outcome. */
export async function createAndSendNotification(input: {
  title: string;
  body: string;
  path: string | null;
  audience: NotificationAudience;
  createdBy: number | null;
}): Promise<{ id: number } & SendResult> {
  const result = await execute(
    `INSERT INTO app_notifications (title, body, link_path, audience, status, created_by)
     VALUES (?, ?, ?, ?, 'sending', ?)`,
    [input.title, input.body, input.path, input.audience, input.createdBy]
  );
  const id = result.insertId;

  let outcome: SendResult = { sent: 0, failed: 0 };
  if (input.audience !== "desktop") {
    try {
      outcome = await sendPushToDevices(id, input.title, input.body, input.path);
    } catch (err) {
      outcome = { sent: 0, failed: 0, error: err instanceof Error ? err.message : String(err) };
    }
  }

  // Desktop apps pick it up from the feed, so a mobile failure doesn't fail
  // the notification unless mobile was the only audience.
  const failedEntirely = input.audience === "mobile" && outcome.sent === 0 && !!outcome.error;
  await execute(
    `UPDATE app_notifications
        SET status = ?, sent_count = ?, failed_count = ?, error_message = ?, sent_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
    [
      failedEntirely ? "failed" : "sent",
      outcome.sent,
      outcome.failed,
      outcome.error ? outcome.error.slice(0, 255) : null,
      id,
    ]
  );
  return { id, ...outcome };
}

export async function deviceCounts(): Promise<{ android: number; ios: number }> {
  try {
    const rows = await query<{ platform: string; total: number }>(
      "SELECT platform, COUNT(*) AS total FROM app_devices WHERE is_active = 1 GROUP BY platform"
    );
    const count = (p: string) => Number(rows.find((r) => r.platform === p)?.total ?? 0);
    return { android: count("android"), ios: count("ios") };
  } catch (err) {
    if (isMissingTable(err)) return { android: 0, ios: 0 };
    throw err;
  }
}
