import { z } from "zod";

/**
 * Public, read-only content for the mobile app (no sign-in), plus the
 * "contact us" enquiry. Served by /api/v1/home, /services, /posts, /contact.
 */

export type ContentFormat = "markdown" | "html";

export type SiteInfo = {
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  website: string;
  email: string;
  phone: string | null;
  /** Digits only, with country code — ready for https://wa.me/<number>. */
  whatsapp: string | null;
  location: { city: string; region: string; country: string };
  social: { linkedin: string; twitter: string; facebook: string };
};

export type ServiceSummary = {
  slug: string;
  title: string;
  /** Buyer-focused heading, e.g. "AI Agent Development Services". */
  heading: string;
  summary: string;
  /** Icon key from the CMS; apps map it to their own icon set. */
  icon: string | null;
  /** Public web page for sharing. */
  url: string;
};

export type ServiceDetail = ServiceSummary & {
  content: string;
  contentFormat: ContentFormat;
};

export type PostSummary = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  /** ISO 8601 */
  publishedAt: string | null;
  readingMinutes: number;
  /** Absolute URL or null. */
  imageUrl: string | null;
  url: string;
};

export type PostDetail = PostSummary & {
  content: string;
  contentFormat: ContentFormat;
  tags: string[];
  updatedAt: string | null;
};

export type HomeHighlight = { value: string; label: string };

/** A "what we do" card; `slug` is the service it links to. */
export type HomeFeature = { slug: string; title: string; description: string };

export type HomeStep = { number: string; title: string; description: string };

export type IndustrySummary = { slug: string; title: string; summary: string; url: string };

export type CaseStudySummary = {
  slug: string;
  title: string;
  client: string;
  industry: string;
  summary: string;
  url: string;
};

export type FaqItem = { question: string; answer: string };

/** Section heading + short text, as on the website home page. */
export type HomeSectionIntro = { title: string; text: string };

export type HomeResponse = {
  site: SiteInfo;
  services: ServiceSummary[];
  latestPosts: PostSummary[];
  // Added for the richer mobile home screen (app 1.1). Optional so the app
  // still works against an older server.
  intro?: { eyebrow: string; headline: string[]; text: string };
  highlights?: HomeHighlight[];
  whatWeDo?: HomeSectionIntro & { items: HomeFeature[] };
  agentComparison?: HomeSectionIntro & { chatbot: string[]; agent: string[] };
  process?: HomeSectionIntro & { steps: HomeStep[] };
  industries?: IndustrySummary[];
  caseStudies?: CaseStudySummary[];
  faqs?: FaqItem[];
};

export type ServicesResponse = { services: ServiceSummary[] };
export type ServiceResponse = { service: ServiceDetail };
export type PostsResponse = {
  posts: PostSummary[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
};
export type PostResponse = { post: PostDetail };

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

/** Mirrors the website's contact form rules. */
export const contactRequestSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email").max(190),
  phone: optionalText(40),
  company: optionalText(190),
  service: optionalText(120),
  message: z
    .string()
    .trim()
    .min(10, "Please write a short message (at least 10 characters)")
    .max(5000),
  consent: z.literal(true, { message: "Please accept the privacy policy" }),
  /** Honeypot: real apps leave this empty. */
  website: z.string().max(0).optional(),
});
export type ContactRequest = z.input<typeof contactRequestSchema>;
export type ContactResponse = { success: true };
