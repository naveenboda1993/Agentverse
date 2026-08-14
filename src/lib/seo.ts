import type { Metadata } from "next";
import { siteConfig } from "./site";

type SeoOptions = {
  title: string;
  description: string;
  path?: string;
  type?: "website" | "article" | "profile";
  publishedTime?: string;
  modifiedTime?: string;
  images?: string[];
  noindex?: boolean;
  keywords?: string[];
};

export function buildMetadata(opts: SeoOptions): Metadata {
  const {
    title,
    description,
    path = "",
    type = "website",
    publishedTime,
    modifiedTime,
    images,
    noindex = false,
    keywords,
  } = opts;

  const url = `${siteConfig.url}${path}`;
  const image = images?.[0] ?? `${siteConfig.url}/og-default.png`;

  return {
    title,
    description,
    keywords: keywords ?? siteConfig.keywords,
    alternates: { canonical: url },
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
