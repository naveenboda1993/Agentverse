/**
 * Shared settings for the main process.
 *
 * The desktop app is a secure shell around the live website, so every web
 * feature (CMS admin, LMS courses and dashboard, blog, services, careers,
 * contact, certificates) works exactly as it does in the browser, with the
 * same login. Only file uploads are sent to the user's browser.
 */

function parseAppUrl(): URL {
  const raw = process.env.AGENTVERSE_URL?.trim() || "https://agentverseai.in";
  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch {
    // fall through to the default
  }
  return new URL("https://agentverseai.in");
}

export const APP_URL = parseAppUrl();
export const APP_ORIGIN = APP_URL.origin;

/** Custom URL scheme: agentverse://courses opens https://agentverseai.in/courses */
export const PROTOCOL = "agentverse";

/** Persistent session so the website login survives restarts. */
export const PARTITION = "persist:agentverse";

/** Pages shown in the "Go" menu. Paths are on the website. */
export const NAV_LINKS: { label: string; path: string; accelerator?: string }[] = [
  { label: "Home", path: "/", accelerator: "CmdOrCtrl+Shift+H" },
  { label: "Services", path: "/services" },
  { label: "Industries", path: "/industries" },
  { label: "Case studies", path: "/case-studies" },
  { label: "Blog", path: "/blog" },
  { label: "Courses", path: "/courses" },
  { label: "Learn", path: "/learn" },
  { label: "My learning", path: "/dashboard", accelerator: "CmdOrCtrl+Shift+D" },
  { label: "Certificates", path: "/certificates" },
  { label: "Careers", path: "/careers" },
  { label: "Contact us", path: "/contact" },
  { label: "Admin panel", path: "/admin", accelerator: "CmdOrCtrl+Shift+A" },
];

/** True when the URL belongs to the website (including the www. host). */
export function isAppUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.origin === APP_ORIGIN) return true;
  const bare = APP_URL.hostname.replace(/^www\./, "");
  return (
    url.protocol === APP_URL.protocol &&
    (url.hostname === bare || url.hostname === `www.${bare}`)
  );
}

/** Links the operating system should open (default browser, mail, phone, WhatsApp). */
export function isExternalSafe(raw: string): boolean {
  try {
    const { protocol } = new URL(raw);
    return ["https:", "http:", "mailto:", "tel:"].includes(protocol);
  } catch {
    return false;
  }
}

/** Website URL for a path such as "/blog". */
export function siteUrl(path = "/"): string {
  return new URL(path, APP_ORIGIN).toString();
}

/**
 * Turns agentverse://blog/my-post?x=1 into https://agentverseai.in/blog/my-post?x=1.
 * Returns null for anything that doesn't end up on the website.
 */
export function deepLinkToUrl(raw: string): string | null {
  const prefix = `${PROTOCOL}:`;
  if (!raw.toLowerCase().startsWith(prefix)) return null;
  const rest = raw.slice(prefix.length).replace(/^\/+/, "");
  try {
    const target = new URL(`/${rest}`, APP_ORIGIN);
    return target.origin === APP_ORIGIN ? target.toString() : null;
  } catch {
    return null;
  }
}
