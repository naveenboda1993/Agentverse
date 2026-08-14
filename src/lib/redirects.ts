import { permanentRedirect, redirect } from "next/navigation";
import { queryOne } from "./db";

/**
 * Checks whether the given pathname has an active redirect configured and,
 * if so, performs the redirect (302 -> 307, anything else -> 308 permanent).
 * Returns true when a redirect was applied.
 */
export async function redirectIfPathRedirected(pathname: string): Promise<boolean> {
  const candidates = [pathname, pathname.replace(/\/+$/, "") || "/"];
  let match: { destination: string; status_code: number } | null = null;
  try {
    match = await queryOne<{ destination: string; status_code: number }>(
      `SELECT destination, status_code FROM redirects
       WHERE is_active = 1 AND source IN (${candidates.map(() => "?").join(",")})`,
      candidates
    );
  } catch {
    // DB unavailable: caller falls through to a plain 404.
  }

  if (match) {
    if (match.status_code === 302) redirect(match.destination);
    permanentRedirect(match.destination);
    return true;
  }
  return false;
}
