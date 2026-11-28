import type { Metadata } from "next";
import { siteConfig, stripBrand } from "./site";

type SeoOptions = {
  title: string;
  description: string;
  path?: string;
  canonicalUrl?: string;
  type?: "website" | "article" | "profile";
  publishedTime?: string;
  modifiedTime?: string;
  images?: string[];
  noindex?: boolean;
  keywords?: string[];
  /** Use the title as-is, without the " | AgentVerse" template (home page). */
  absoluteTitle?: boolean;
};

export function buildMetadata(opts: SeoOptions): Metadata {
  const {
    title: rawTitle,
    description: rawDescription,
    path = "",
    canonicalUrl,
    type = "website",
    publishedTime,
    modifiedTime,
    images,
    noindex = false,
    keywords,
    absoluteTitle = false,
  } = opts;
  const stripped = stripBrand(rawTitle);
  // Drop the " | AgentVerse" template suffix when it would push the title past ~60 chars
  // (Google truncates there) or when the title already names the brand.
  const useAbsolute =
    absoluteTitle ||
    stripped.length + BRAND_SUFFIX.length > MAX_TITLE ||
    /agentverse/i.test(stripped);
  const title = absoluteTitle ? rawTitle : stripped;
  const description = clampDescription(rawDescription);

  const url = `${siteConfig.url}${path}`;
  const canonical = canonicalUrl || url;
  const image = images?.[0] ?? `${siteConfig.url}/og-default.png`;

  return {
    title: useAbsolute ? { absolute: title } : title,
    description,
    keywords: keywords ?? siteConfig.keywords,
    alternates: { canonical },
    robots: {
      index: !noindex,
      follow: !noindex,
      googleBot: { index: !noindex, follow: !noindex },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      type,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    metadataBase: new URL(siteConfig.url),
  };
}

const MAX_TITLE = 60;
const BRAND_SUFFIX = ` | ${siteConfig.shortName}`;
const MAX_DESCRIPTION = 155;

/** Keeps meta descriptions under ~155 chars, cutting at a word boundary. */
export function clampDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= MAX_DESCRIPTION) return clean;
  const cut = clean.slice(0, MAX_DESCRIPTION - 1);
  const atWord = cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:.\-–—]+$/, "");
  return `${atWord || cut}…`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
