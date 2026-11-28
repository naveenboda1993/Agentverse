import type { PostsResponse } from "@agentverse/shared";
import { getPublishedPosts } from "@/lib/content";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { postSummary } from "@/lib/api/content";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** GET /api/v1/posts?page=1&pageSize=10 — published blog posts, newest first. Public. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const pageSize = Math.min(30, Math.max(1, Math.floor(Number(params.get("pageSize")) || 10)));

  try {
    const all = await getPublishedPosts();
    const start = (page - 1) * pageSize;
    const posts = all.slice(start, start + pageSize).map(postSummary);
    return apiJson<PostsResponse>(
      request,
      { posts, page, pageSize, total: all.length, hasMore: start + pageSize < all.length },
      200,
      300
    );
  } catch {
    return apiError(request, 500, "server_error", "Could not load posts. Please try again.");
  }
}
