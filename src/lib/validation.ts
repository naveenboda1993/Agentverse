import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(190),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  company: z.string().trim().max(190).optional().or(z.literal("")),
  service: z.string().trim().max(120).optional().or(z.literal("")),
  message: z
    .string()
    .trim()
    .min(10, "Please write a short message (at least 10 characters)")
    .max(5000),
  budget: z.string().trim().max(60).optional().or(z.literal("")),
  timeline: z.string().trim().max(60).optional().or(z.literal("")),
  consent: z.boolean().refine((v) => v, "Please accept the privacy policy"),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email").max(190),
});

export const careerApplicationSchema = z.object({
  job_id: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(190),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  portfolio_url: z.string().trim().url().optional().or(z.literal("")),
  cover_letter: z.string().trim().max(5000).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(190),
  password: z.string().min(6).max(200),
});

export const postSchema = z.object({
  title: z.string().trim().min(3).max(190),
  slug: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().max(500).optional().or(z.literal("")),
  // Quill saves every space as &nbsp;, which stops text wrapping on phones.
  content: z
    .string()
    .min(10)
    .transform((html) => html.replace(/&nbsp;/g, " ")),
  category_id: z.coerce.number().int().optional(),
  tags: z.string().optional().or(z.literal("")),
  status: z.enum(["draft", "published", "scheduled"]),
  featured_image: z.string().optional().or(z.literal("")),
  seo_title: z.string().max(190).optional().or(z.literal("")),
  meta_description: z.string().max(320).optional().or(z.literal("")),
});

export const faqSchema = z.object({
  question: z.string().trim().min(3).max(500),
  answer: z.string().trim().min(3),
  category: z.string().trim().max(120).optional().or(z.literal("")),
  order_index: z.coerce.number().int().optional(),
  is_published: z.coerce.number().int().optional(),
});

export const jobSchema = z.object({
  title: z.string().trim().min(2).max(190),
  department: z.string().trim().max(120).optional().or(z.literal("")),
  location: z.string().trim().max(120).optional().or(z.literal("")),
  employment_type: z.string().trim().max(60).optional().or(z.literal("")),
  experience: z.string().trim().max(120).optional().or(z.literal("")),
  skills: z.string().trim().max(500).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  responsibilities: z.string().optional().or(z.literal("")),
  requirements: z.string().optional().or(z.literal("")),
  application_deadline: z.string().optional().or(z.literal("")),
  is_active: z.coerce.number().int().optional(),
});

export const sectionSchema = z.object({
  title: z.string().trim().min(2).max(190),
  slug: z.string().trim().max(190).optional().or(z.literal("")),
  icon: z.string().trim().max(60).optional().or(z.literal("")),
  short_description: z.string().trim().max(500).optional().or(z.literal("")),
  description: z.string().optional().or(z.literal("")),
  status: z.enum(["draft", "published"]),
  sort_order: z.coerce.number().int().optional(),
  seo_title: z.string().max(190).optional().or(z.literal("")),
  meta_description: z.string().max(320).optional().or(z.literal("")),
});

export const industrySchema = sectionSchema.omit({ icon: true });

export const learnSchema = z.object({
  title: z.string().trim().min(3).max(190),
  slug: z.string().trim().max(200).optional().or(z.literal("")),
  category: z.string().trim().min(1).max(100),
  excerpt: z.string().trim().max(500).optional().or(z.literal("")),
  content: z.string().min(10),
  status: z.enum(["draft", "published"]),
  seo_title: z.string().max(190).optional().or(z.literal("")),
  meta_description: z.string().max(320).optional().or(z.literal("")),
});

export const caseStudySchema = z.object({
  title: z.string().trim().min(3).max(190),
  slug: z.string().trim().max(200).optional().or(z.literal("")),
  client: z.string().trim().max(120).optional().or(z.literal("")),
  industry: z.string().trim().max(120).optional().or(z.literal("")),
  summary: z.string().trim().max(500).optional().or(z.literal("")),
  challenge: z.string().optional().or(z.literal("")),
  solution: z.string().optional().or(z.literal("")),
  technology: z.string().optional().or(z.literal("")),
  architecture: z.string().optional().or(z.literal("")),
  implementation: z.string().optional().or(z.literal("")),
  results: z.string().optional().or(z.literal("")),
  lessons: z.string().optional().or(z.literal("")),
  status: z.enum(["draft", "published"]),
  seo_title: z.string().max(190).optional().or(z.literal("")),
  meta_description: z.string().max(320).optional().or(z.literal("")),
});

export const pageSchema = z.object({
  title: z.string().trim().min(2).max(190),
  slug: z.string().trim().max(190).optional().or(z.literal("")),
  content: z.string().optional().or(z.literal("")),
  template: z.string().trim().max(60).optional().or(z.literal("default")),
  status: z.enum(["draft", "published"]),
  seo_title: z.string().max(190).optional().or(z.literal("")),
  meta_description: z.string().max(320).optional().or(z.literal("")),
});

export const contentCalendarSchema = z.object({
  content_title: z.string().trim().min(2).max(190),
  target_keyword: z.string().trim().max(190).optional().or(z.literal("")),
  content_type: z.string().trim().max(60).optional().or(z.literal("")),
  category: z.string().trim().max(120).optional().or(z.literal("")),
  author_id: z.coerce.number().int().optional(),
  publish_date: z.string().optional().or(z.literal("")),
  status: z.enum(["idea", "draft", "in_progress", "review", "scheduled", "published"]),
  seo_score: z.coerce.number().int().min(0).max(100).optional(),
  aeo_status: z.enum(["not_started", "in_progress", "done"]).optional(),
  geo_status: z.enum(["not_started", "in_progress", "done"]).optional(),
  internal_links: z.string().trim().max(500).optional().or(z.literal("")),
  external_references: z.string().trim().max(500).optional().or(z.literal("")),
});

export const redirectSchema = z.object({
  source: z.string().trim().min(1).max(500),
  destination: z.string().trim().min(1).max(500),
  status_code: z.coerce.number().int().refine((v) => v === 301 || v === 302),
  is_active: z.coerce.number().int().optional(),
});

export const SETTING_KEYS = [
  "site_name",
  "tagline",
  "contact_email",
  "contact_phone",
  "whatsapp_number",
  "headquarters",
  "newsletter_blurb",
  "footer_about",
  "meta_keywords",
  "contact_form_enabled",
  "newsletter_enabled",
  "ga_measurement_id",
  "clarity_id",
  "plausible_domain",
] as const;

// partialRecord: zod 4's z.record with enum keys requires every key, but the
// admin form only sends a subset of SETTING_KEYS.
export const settingsSchema = z.partialRecord(
  z.enum(SETTING_KEYS),
  z.string().trim().max(2000)
);

export const createUserSchema = z.object({
  email: z.string().trim().email().max(190),
  password: z
    .string()
    .min(8)
    .max(200)
    .optional()
    .or(z.literal("")),
  name: z.string().trim().min(2).max(120),
  role: z.enum(["admin", "editor", "author", "viewer", "video"]),
});
