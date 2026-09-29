import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";
import { query } from "@/lib/db";

// Read MySQL per request: otherwise the sitemap is frozen at build time and the
// build fails when the database is not reachable from the build machine.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/services`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/industries`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/blog`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/learn`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/courses`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/case-studies`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/careers`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/faq`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy-policy`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ];

  const [services, industries, posts, learnArticles, caseStudies] = await Promise.all([
    query<{ slug: string; updated_at: Date | null }>(
      "SELECT slug, updated_at FROM services WHERE status = 'published'"
    ),
    query<{ slug: string; updated_at: Date | null }>(
      "SELECT slug, updated_at FROM industries WHERE status = 'published'"
    ),
    query<{ slug: string; published_at: Date | null }>(
      "SELECT slug, published_at FROM posts WHERE status = 'published' AND published_at IS NOT NULL"
    ),
    query<{ slug: string; category: string; published_at: Date | null }>(
      "SELECT slug, category, published_at FROM educational_articles WHERE status = 'published' AND published_at IS NOT NULL"
    ),
    query<{ slug: string; updated_at: Date | null }>(
      "SELECT slug, updated_at FROM case_studies WHERE status = 'published'"
    ),
  ]);

  const servicePages: MetadataRoute.Sitemap = services.map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: s.updated_at ? new Date(s.updated_at) : new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const industryPages: MetadataRoute.Sitemap = industries.map((i) => ({
    url: `${base}/industries/${i.slug}`,
    lastModified: i.updated_at ? new Date(i.updated_at) : new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const postPages: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${base}/blog/${p.slug}`,
    lastModified: new Date(p.published_at!),
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));

  const learnPages: MetadataRoute.Sitemap = learnArticles.map((a) => ({
    url: `${base}/learn/${a.category.replace(/\s+/g, "-")}/${a.slug}`,
    lastModified: new Date(a.published_at!),
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));

  const caseStudyPages: MetadataRoute.Sitemap = caseStudies.map((c) => ({
    url: `${base}/case-studies/${c.slug}`,
    lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
    changeFrequency: "yearly" as const,
    priority: 0.7,
  }));

  // Courses table only exists once the LMS migration has run.
  const courses = await query<{ slug: string; updated_at: Date | null }>(
    "SELECT slug, updated_at FROM courses WHERE status = 'published'"
  ).catch(() => []);
  const coursePages: MetadataRoute.Sitemap = courses.map((c) => ({
    url: `${base}/courses/${c.slug}`,
    lastModified: c.updated_at ? new Date(c.updated_at) : new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  return [
    ...staticPages,
    ...coursePages,
    ...servicePages,
    ...industryPages,
    ...postPages,
    ...learnPages,
    ...caseStudyPages,
  ];
}
