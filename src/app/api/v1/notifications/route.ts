import type { NotificationsResponse } from "@agentverse/shared";
import { getNotificationFeed } from "@/lib/api/apps";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/**
 * GET /api/v1/notifications?after=<id>&audience=desktop|mobile
 * Latest sent notifications (newest first, max 10), used by the desktop app
 * to show native notifications. Public: notifications are announcements.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const after = Math.max(0, Math.floor(Number(params.get("after")) || 0));
  const audience = params.get("audience") === "mobile" ? "mobile" : "desktop";

  try {
    const notifications = await getNotificationFeed(after, audience);
    return apiJson<NotificationsResponse>(request, { notifications }, 200, 60);
  } catch {
    return apiError(request, 500, "server_error", "Could not load notifications.");
  }
}
