import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";
import { query } from "@/lib/db";

// Read MySQL per request: otherwise the sitemap is frozen at build time and the
// build fails when the database is not reachable from the build machine.
export const dynamic = "force-dynamic";

type Row = { slug: string; updated_at: Date | null; published_at?: Date | null };

/**
 * lastmod must be each page's real update date. Google ignores lastmod on sites where it
 * always equals "now", so never fall back to the request time.
 */
const STATIC_UPDATED = new Date(`${siteConfig.staticPagesUpdatedAt}T00:00:00Z`);

function latest(dates: (Date | null | undefined)[], fallback = STATIC_UPDATED): Date {
  const times = dates.filter((d): d is Date => !!d).map((d) => new Date(d).getTime());
  return times.length ? new Date(Math.max(...times)) : fallback;
}

function rowDate(r: Row): Date {
  return latest([r.updated_at, r.published_at]);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;

  const [services, industries, posts, learnArticles, caseStudies, faqs] = await Promise.all([
    query<Row>("SELECT slug, updated_at FROM services WHERE status = 'published'"),
    query<Row>("SELECT slug, updated_at FROM industries WHERE status = 'published'"),
    query<Row>(
      "SELECT slug, updated_at, published_at FROM posts WHERE status = 'published' AND published_at IS NOT NULL"
    ),
    query<Row & { category: string }>(
      "SELECT slug, category, updated_at, published_at FROM educational_articles WHERE status = 'published' AND published_at IS NOT NULL"
    ),
    query<Row>("SELECT slug, updated_at, published_at FROM case_studies WHERE status = 'published'"),
    query<{ updated_at: Date | null }>("SELECT MAX(updated_at) AS updated_at FROM faqs").catch(
      () => []
    ),
  ]);

  // Courses table only exists once the LMS migration has run.
  const courses = await query<Row>(
    "SELECT slug, updated_at FROM courses WHERE status = 'published'"
  ).catch(() => [] as Row[]);

  const page = (
    path: string,
    lastModified: Date,
    changeFrequency: NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>,
    priority: number
  ) => ({ url: `${base}${path}`, lastModified, changeFrequency, priority });

  const contentUpdated = latest([...services, ...industries, ...posts].map(rowDate));

  const staticPages: MetadataRoute.Sitemap = [
    page("", latest([STATIC_UPDATED, contentUpdated]), "weekly", 1.0),
    page("/about", STATIC_UPDATED, "monthly", 0.8),
    page("/contact", STATIC_UPDATED, "monthly", 0.8),
    page("/services", latest([STATIC_UPDATED, ...services.map(rowDate)]), "weekly", 0.9),
    page("/industries", latest([STATIC_UPDATED, ...industries.map(rowDate)]), "weekly", 0.9),
    page("/blog", latest(posts.map(rowDate)), "weekly", 0.9),
    page("/learn", latest(learnArticles.map(rowDate)), "weekly", 0.9),
    page("/courses", latest(courses.map(rowDate)), "weekly", 0.9),
    page("/case-studies", latest(caseStudies.map(rowDate)), "monthly", 0.7),
    page("/careers", STATIC_UPDATED, "monthly", 0.7),
    page("/download", STATIC_UPDATED, "monthly", 0.5),
    page("/faq", latest([STATIC_UPDATED, faqs[0]?.updated_at]), "monthly", 0.6),
    page("/privacy-policy", STATIC_UPDATED, "yearly", 0.3),
    page("/terms", STATIC_UPDATED, "yearly", 0.3),
  ];

  return [
    ...staticPages,
    ...courses.map((c) => page(`/courses/${c.slug}`, rowDate(c), "monthly", 0.8)),
    ...services.map((s) => page(`/services/${s.slug}`, rowDate(s), "monthly", 0.8)),
    ...industries.map((i) => page(`/industries/${i.slug}`, rowDate(i), "monthly", 0.8)),
    ...posts.map((p) => page(`/blog/${p.slug}`, rowDate(p), "yearly", 0.7)),
    ...learnArticles.map((a) =>
      page(`/learn/${a.category.replace(/\s+/g, "-")}/${a.slug}`, rowDate(a), "yearly", 0.7)
    ),
    // Case studies have no detail pages (they render on /case-studies), so they are covered above.
  ];
}
