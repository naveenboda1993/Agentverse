/**
 * Converts a YouTube, Vimeo or Bunny Stream link into an embeddable player URL.
 * Returns null for anything else, so arbitrary sites can never be framed.
 * The CSP frame-src in next.config.mjs allows exactly these hosts.
 */
export function toEmbedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.replace(/^www\.|^m\./, "");

  // YouTube: watch?v=, youtu.be/, /embed/, /shorts/, /live/
  if (host === "youtube.com" || host === "youtube-nocookie.com" || host === "youtu.be") {
    let id: string | null = null;
    if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
    else if (url.pathname === "/watch") id = url.searchParams.get("v");
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
      id = m?.[1] ?? null;
    }
    if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
    const start = url.searchParams.get("t") || url.searchParams.get("start");
    const startSec = start ? parseInt(start, 10) : 0;
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${startSec > 0 ? `&start=${startSec}` : ""}`;
  }

  // Vimeo: vimeo.com/123456789[/hash] or player.vimeo.com/video/123456789?h=hash
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = url.pathname.match(/(?:\/video)?\/(\d+)(?:\/([A-Za-z0-9]+))?/);
    if (!m) return null;
    const hash = url.searchParams.get("h") || m[2];
    return `https://player.vimeo.com/video/${m[1]}${hash ? `?h=${hash}` : ""}`;
  }

  // Bunny Stream: iframe.mediadelivery.net/embed/<lib>/<id> or /play/<lib>/<id>
  if (host === "iframe.mediadelivery.net" || host === "player.mediadelivery.net") {
    const m = url.pathname.match(/^\/(?:embed|play)\/(\d+)\/([A-Za-z0-9-]+)/);
    if (!m) return null;
    const token = url.searchParams.get("token");
    const expires = url.searchParams.get("expires");
    const auth = token && expires ? `&token=${encodeURIComponent(token)}&expires=${encodeURIComponent(expires)}` : "";
    return `https://iframe.mediadelivery.net/embed/${m[1]}/${m[2]}?autoplay=false&preload=true${auth}`;
  }

  return null;
}

export function isSupportedVideoUrl(raw: string | null | undefined): boolean {
  return toEmbedUrl(raw) !== null;
}
