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
    description,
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
  const title = absoluteTitle ? rawTitle : stripBrand(rawTitle);

  const url = `${siteConfig.url}${path}`;
  const canonical = canonicalUrl || url;
  const image = images?.[0] ?? `${siteConfig.url}/og-default.png`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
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

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
