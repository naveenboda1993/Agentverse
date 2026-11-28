import type { AppConfigResponse } from "@agentverse/shared";
import { getAppConfig } from "@/lib/api/apps";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/**
 * GET /api/v1/config — minimum / latest app versions and store links, edited
 * in Admin → Apps. Apps below the minimum version show an "Update required" screen.
 */
export async function GET(request: Request) {
  try {
    return apiJson<AppConfigResponse>(request, await getAppConfig(), 200, 300);
  } catch {
    return apiError(request, 500, "server_error", "Could not load app settings.");
  }
}
