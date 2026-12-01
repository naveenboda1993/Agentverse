import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

/**
 * Render workers (Kaggle, laptop, RunPod…) authenticate with
 *   Authorization: Bearer <WORKER_SECRET>
 * Returns a 401/503 response to send back, or null when the caller is allowed.
 */
export function requireWorker(request: Request): NextResponse | null {
  const secret = (process.env.WORKER_SECRET || "").trim();
  if (secret.length < 24) {
    return NextResponse.json({ error: "Worker API is not configured" }, { status: 503 });
  }
  const header = request.headers.get("authorization") || "";
  const given = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export const UUID = /^[0-9a-f-]{36}$/;
