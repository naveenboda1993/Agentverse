import type { MeResponse } from "@agentverse/shared";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { authenticate } from "@/lib/api/tokens";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** GET /api/v1/me — the signed-in account. Requires `Authorization: Bearer <access token>`. */
export async function GET(request: Request) {
  const auth = await authenticate(request);
  if (!auth) {
    return apiError(request, 401, "unauthorized", "Please sign in again.");
  }
  return apiJson<MeResponse>(request, { user: auth.user });
}
