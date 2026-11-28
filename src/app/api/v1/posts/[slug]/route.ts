import type { PostResponse } from "@agentverse/shared";
import { getPostBySlug } from "@/lib/content";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { postDetail } from "@/lib/api/content";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** GET /api/v1/posts/:slug — one blog post with its full content. Public. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const post = await getPostBySlug(slug);
    if (!post) return apiError(request, 404, "not_found", "Post not found.");
    return apiJson<PostResponse>(request, { post: postDetail(post) }, 200, 300);
  } catch {
    return apiError(request, 500, "server_error", "Could not load this post. Please try again.");
  }
}
