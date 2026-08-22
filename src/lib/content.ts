import { query, queryOne } from "./db";
import { readingTime } from "./db";
import type {
  Service,
  Industry,
  Faq,
  Post,
  EducationalArticle,
  CaseStudy,
  CareerJob,
} from "@/types";

export async function getSiteSettings(): Promise<Record<string, string>> {
  const rows = await query<{ setting_key: string; setting_value: string | null }>(
    "SELECT setting_key, setting_value FROM settings"
  );
  const out: Record<string, string> = {};
  for (const row of rows) {
    out[row.setting_key] = row.setting_value ?? "";
  }
  return out;
}

export async function getPublishedServices(): Promise<Service[]> {  const rows = await query<Service>(
    `SELECT s.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM services s
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'service' AND seo.entity_id = s.id
     WHERE s.status = 'published'
     ORDER BY s.sort_order ASC`
  );
  return rows;
}

export async function getServiceBySlug(slug: string): Promise<Service | null> {
  return queryOne<Service>(
    `SELECT s.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM services s
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'service' AND seo.entity_id = s.id
     WHERE s.slug = ? AND s.status = 'published'`,
    [slug]
  );
}

export async function getPublishedIndustries(): Promise<Industry[]> {
  return query<Industry>(
    `SELECT i.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM industries i
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'industry' AND seo.entity_id = i.id
     WHERE i.status = 'published'
     ORDER BY i.sort_order ASC`
  );
}

export async function getIndustryBySlug(slug: string): Promise<Industry | null> {
  return queryOne<Industry>(
    `SELECT i.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM industries i
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'industry' AND seo.entity_id = i.id
     WHERE i.slug = ? AND i.status = 'published'`,
    [slug]
  );
}

export async function getPublishedFaqs(): Promise<Faq[]> {
  return query<Faq>(`SELECT * FROM faqs WHERE is_published = 1 ORDER BY order_index ASC, id ASC`);
}

type PostRow = Omit<Post, "tags" | "is_featured"> & {
  is_featured: number;
};

const POST_SELECT = `SELECT p.id, p.title, p.slug, p.excerpt, p.content, p.featured_image,
            p.status, p.is_featured, p.published_at, p.reading_time,
            u.name AS author,
            c.name AS category, c.slug AS category_slug,
            seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM posts p
     LEFT JOIN users u ON u.id = p.author_id
     LEFT JOIN post_categories c ON c.id = p.category_id
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'post' AND seo.entity_id = p.id`;

export async function getPublishedPosts(limit?: number): Promise<Post[]> {
  const rows = await query<PostRow>(
    `${POST_SELECT}
     WHERE p.status = 'published' AND p.published_at IS NOT NULL
     ORDER BY p.published_at DESC
     ${limit ? `LIMIT ${clampLimit(limit)}` : ""}`
  );
  return Promise.all(rows.map(withTags));
}

export async function getFeaturedPosts(limit = 3): Promise<Post[]> {
  const rows = await query<PostRow>(
    `${POST_SELECT}
     WHERE p.status = 'published' AND p.published_at IS NOT NULL
     ORDER BY p.is_featured DESC, p.published_at DESC
     LIMIT ${clampLimit(limit)}`
  );
  return Promise.all(rows.map(withTags));
}

function clampLimit(limit: number): number {
  const safe = Number.isInteger(limit) ? limit : 3;
  return Math.min(Math.max(safe, 1), 100);
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const row = await queryOne<PostRow>(
    `${POST_SELECT}
     WHERE p.slug = ? AND p.status = 'published'`,
    [slug]
  );
  if (!row) return null;
  return withTags(row);
}

async function withTags(post: PostRow): Promise<Post> {
  const tags = await query<{ name: string; slug: string }>(
    `SELECT t.name, t.slug FROM post_tags t
     JOIN post_tag_relations r ON r.tag_id = t.id
     WHERE r.post_id = ? ORDER BY t.name ASC`,
    [post.id]
  );
  return { ...post, is_featured: Boolean(post.is_featured), tags: tags.map((t) => t.name) };
}

export async function getRelatedPosts(post: Post, limit = 3): Promise<Post[]> {
  const tagMatch =
    post.tags.length > 0
      ? `OR p.id IN (
           SELECT r.post_id FROM post_tag_relations r
           JOIN post_tags t ON t.id = r.tag_id
           WHERE t.name IN (${post.tags.map(() => "?").join(",")})
         )`
      : "";
  const rows = await query<PostRow>(
    `${POST_SELECT}
     WHERE p.status = 'published' AND p.published_at IS NOT NULL
       AND p.id != ?
       AND (c.slug = ? ${tagMatch})
     ORDER BY p.published_at DESC
     LIMIT ${clampLimit(limit)}`,
    [post.id, post.category_slug, ...post.tags]
  );
  return Promise.all(rows.map(withTags));
}

export async function getCategories(): Promise<{ name: string; slug: string; count: number }[]> {
  return query(
    `SELECT c.name, c.slug, COUNT(p.id) AS count
     FROM post_categories c
     LEFT JOIN posts p ON p.category_id = c.id AND p.status = 'published'
     GROUP BY c.id ORDER BY c.name ASC`
  );
}

export async function getTags(): Promise<{ name: string; slug: string; count: number }[]> {
  return query(
    `SELECT t.name, t.slug, COUNT(r.post_id) AS count
     FROM post_tags t
     LEFT JOIN post_tag_relations r ON r.tag_id = t.id
     GROUP BY t.id ORDER BY t.name ASC`
  );
}

export async function getPublishedLearnArticles(): Promise<EducationalArticle[]> {
  return query<EducationalArticle>(
    `SELECT a.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM educational_articles a
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'learn' AND seo.entity_id = a.id
     WHERE a.status = 'published' AND a.published_at IS NOT NULL
     ORDER BY a.published_at DESC`
  );
}

export async function getLearnArticleBySlug(slug: string): Promise<EducationalArticle | null> {
  return queryOne<EducationalArticle>(
    `SELECT a.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM educational_articles a
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'learn' AND seo.entity_id = a.id
     WHERE a.slug = ? AND a.status = 'published'`,
    [slug]
  );
}

export async function getLearnCategories(): Promise<string[]> {
  const rows = await query<{ category: string }>(
    `SELECT DISTINCT category FROM educational_articles
     WHERE status = 'published' ORDER BY category ASC`
  );
  return rows.map((r) => r.category);
}

export async function getPublishedCaseStudies(): Promise<CaseStudy[]> {
  return query<CaseStudy>(
    `SELECT cs.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM case_studies cs
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'case_study' AND seo.entity_id = cs.id
     WHERE cs.status = 'published'
     ORDER BY cs.published_at DESC`
  );
}

export async function getCaseStudyBySlug(slug: string): Promise<CaseStudy | null> {
  return queryOne<CaseStudy>(
    `SELECT cs.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM case_studies cs
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'case_study' AND seo.entity_id = cs.id
     WHERE cs.slug = ? AND cs.status = 'published'`,
    [slug]
  );
}

export type CmsPage = {
  id: number;
  title: string;
  slug: string;
  content: string | null;
  template: string;
  status: string;
  published_at: Date | null;
  seo_title?: string;
  meta_description?: string;
  canonical_url?: string;
  og_image?: string;
};

export async function getPublishedPageBySlug(slug: string): Promise<CmsPage | null> {
  return queryOne<CmsPage>(
    `SELECT p.*, seo.seo_title, seo.meta_description, seo.canonical_url, seo.og_image
     FROM pages p
     LEFT JOIN seo_metadata seo ON seo.entity_type = 'page' AND seo.entity_id = p.id
     WHERE p.slug = ? AND p.status = 'published'`,
    [slug]
  );
}

export async function getActiveJobs(): Promise<CareerJob[]> {  const rows = await query<CareerJob>(
    `SELECT * FROM career_jobs WHERE is_active = 1
     ORDER BY created_at DESC`
  );
  return rows.filter(
    (j) => !j.application_deadline || new Date(j.application_deadline) >= new Date()
  );
}

export async function getJobById(id: number): Promise<CareerJob | null> {
  return queryOne<CareerJob>(`SELECT * FROM career_jobs WHERE id = ? AND is_active = 1`, [id]);
}

export { readingTime };
