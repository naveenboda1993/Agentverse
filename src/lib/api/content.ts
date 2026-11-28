import type {
  ContentFormat,
  PostDetail,
  PostSummary,
  ServiceDetail,
  ServiceSummary,
  SiteInfo,
} from "@agentverse/shared";
import { getSiteSettings } from "@/lib/content";
import { resolveAuthor, serviceSeo, siteConfig } from "@/lib/site";
import type { Post, Service } from "@/types";

/** Maps CMS rows to the public shapes in @agentverse/shared. */

export function absoluteUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${siteConfig.url}${path.startsWith("/") ? "" : "/"}${path}`;
}

function contentFormat(content: string): ContentFormat {
  const trimmed = content.trim();
  return trimmed.startsWith("<") && /[a-z][\s\S]*>/.test(trimmed) ? "html" : "markdown";
}

function iso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export async function siteInfo(): Promise<SiteInfo> {
  let settings: Record<string, string> = {};
  try {
    settings = await getSiteSettings();
  } catch {
    // Fall back to static config if settings can't be read.
  }
  const phone = settings.contact_phone?.trim() || null;
  const whatsapp = (settings.whatsapp_number || phone || "").replace(/[^\d]/g, "") || null;
  const { city, region, countryName } = siteConfig.location;
  return {
    name: siteConfig.name,
    shortName: siteConfig.shortName,
    tagline: settings.tagline || siteConfig.tagline,
    description: siteConfig.homeDescription,
    website: siteConfig.url,
    email: settings.contact_email || siteConfig.email,
    phone,
    whatsapp,
    location: { city, region, country: countryName },
    social: { ...siteConfig.social },
  };
}

export function serviceSummary(s: Service): ServiceSummary {
  return {
    slug: s.slug,
    title: s.title,
    heading: serviceSeo[s.slug]?.h1 || s.title,
    summary: s.short_description,
    icon: s.icon || null,
    url: `${siteConfig.url}/services/${s.slug}`,
  };
}

export function serviceDetail(s: Service): ServiceDetail {
  return {
    ...serviceSummary(s),
    content: s.description || "",
    contentFormat: contentFormat(s.description || ""),
  };
}

export function postSummary(p: Post): PostSummary {
  return {
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || "",
    category: p.category || "",
    author: resolveAuthor(p.author).name,
    publishedAt: iso(p.published_at),
    readingMinutes: p.reading_time || 1,
    imageUrl: absoluteUrl(p.featured_image),
    url: `${siteConfig.url}/blog/${p.slug}`,
  };
}

export function postDetail(p: Post): PostDetail {
  return {
    ...postSummary(p),
    content: p.content || "",
    contentFormat: contentFormat(p.content || ""),
    tags: p.tags || [],
    updatedAt: iso(p.updated_at),
  };
}
