import type { ServiceResponse } from "@agentverse/shared";
import { getServiceBySlug } from "@/lib/content";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { serviceDetail } from "@/lib/api/content";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** GET /api/v1/services/:slug — one service with its full description. Public. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const service = await getServiceBySlug(slug);
    if (!service) return apiError(request, 404, "not_found", "Service not found.");
    return apiJson<ServiceResponse>(request, { service: serviceDetail(service) }, 200, 300);
  } catch {
    return apiError(request, 500, "server_error", "Could not load this service. Please try again.");
  }
}
