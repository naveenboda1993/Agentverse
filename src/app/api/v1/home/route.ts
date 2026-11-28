import type { HomeResponse } from "@agentverse/shared";
import { getFeaturedPosts, getPublishedServices } from "@/lib/content";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { postSummary, serviceSummary, siteInfo } from "@/lib/api/content";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** GET /api/v1/home — company details, services and latest posts for the app home screen. Public. */
export async function GET(request: Request) {
  try {
    const [site, services, posts] = await Promise.all([
      siteInfo(),
      getPublishedServices(),
      getFeaturedPosts(5),
    ]);
    return apiJson<HomeResponse>(
      request,
      {
        site,
        services: services.map(serviceSummary),
        latestPosts: posts.map(postSummary),
      },
      200,
      300
    );
  } catch {
    return apiError(request, 500, "server_error", "Could not load content. Please try again.");
  }
}
