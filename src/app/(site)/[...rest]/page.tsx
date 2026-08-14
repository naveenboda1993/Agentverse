import { notFound, permanentRedirect, redirect } from "next/navigation";
import { queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function CatchAll({ params }: { params: Promise<{ rest: string[] }> }) {
  const { rest } = await params;
  const rawPath = `/${rest.join("/")}`;
  const candidates = [rawPath, rawPath.replace(/\/+$/, "") || "/", rest.join("/")];

  let match: { destination: string; status_code: number } | null = null;
  try {
    match = await queryOne<{ destination: string; status_code: number }>(
      `SELECT destination, status_code FROM redirects
       WHERE is_active = 1 AND source IN (${candidates.map(() => "?").join(",")})`,
      candidates
    );
  } catch {
    // DB unavailable: fall through to a plain 404.
  }

  if (match) {
    if (match.status_code === 302) redirect(match.destination);
    permanentRedirect(match.destination);
  }

  notFound();
}
