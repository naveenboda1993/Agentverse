import type { ServicesResponse } from "@agentverse/shared";
import { getPublishedServices } from "@/lib/content";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { serviceSummary } from "@/lib/api/content";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** GET /api/v1/services — published services. Public. */
export async function GET(request: Request) {
  try {
    const services = await getPublishedServices();
    return apiJson<ServicesResponse>(request, { services: services.map(serviceSummary) }, 200, 300);
  } catch {
    return apiError(request, 500, "server_error", "Could not load services. Please try again.");
  }
}
