import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";
import {
  getPublishedServices,
  getPublishedIndustries,
  getPublishedPosts,
  getPublishedLearnArticles,
  getPublishedCaseStudies,
} from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = siteConfig.url;
  const now = new Date().toISOString();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${url}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${url}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${url}/industries`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${url}/case-studies`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${url}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${url}/learn`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${url}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${url}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${url}/careers`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${url}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${url}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  const [services, industries, posts, learn, caseStudies] = await Promise.all([
    getPublishedServices(),
    getPublishedIndustries(),
    getPublishedPosts(),
    getPublishedLearnArticles(),
    getPublishedCaseStudies(),
  ]);

  const serviceRoutes = services.map((s) => ({
    url: `${url}/services/${s.slug}`,
    lastModified: new Date(s.updated_at || now).toISOString(),
    changeFrequency: "monthly" as const,
    priority: 0.9,
  }));

  const industryRoutes = industries.map((i) => ({
    url: `${url}/industries/${i.slug}`,
    lastModified: new Date(i.updated_at || now).toISOString(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const postRoutes = posts.map((p) => ({
    url: `${url}/blog/${p.slug}`,
    lastModified: p.published_at ? new Date(p.published_at).toISOString() : now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const learnRoutes = learn.map((a) => ({
    url: `${url}/learn/${a.category.replace(/\s+/g, "-")}/${a.slug}`,
    lastModified: a.published_at ? new Date(a.published_at).toISOString() : now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const caseStudyRoutes = caseStudies.map((cs) => ({
    url: `${url}/case-studies#${cs.slug}`,
    lastModified: cs.published_at ? new Date(cs.published_at).toISOString() : now,
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [
    ...staticRoutes,
    ...serviceRoutes,
    ...industryRoutes,
    ...postRoutes,
    ...learnRoutes,
    ...caseStudyRoutes,
  ];
}
