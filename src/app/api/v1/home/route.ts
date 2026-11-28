import type { HomeResponse } from "@agentverse/shared";
import {
  getFeaturedPosts,
  getPublishedCaseStudies,
  getPublishedFaqs,
  getPublishedIndustries,
  getPublishedServices,
} from "@/lib/content";
import { apiError, apiJson, apiPreflight } from "@/lib/api/http";
import { postSummary, serviceSummary, siteInfo } from "@/lib/api/content";
import { siteConfig } from "@/lib/site";
import {
  chatbotVsAgent,
  homeHighlights,
  homeIntro,
  processIntro,
  processSteps,
  whatWeDo,
  whatWeDoIntro,
} from "@/lib/home-content";

export const dynamic = "force-dynamic";

export const OPTIONS = apiPreflight;

/** Plain text for the app: FAQ answers may contain simple HTML from the CMS editor. */
function plainText(value: string | null | undefined): string {
  return (value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Optional sections must never break the home screen: an error just leaves them empty. */
async function optional<T>(load: () => Promise<T[]>): Promise<T[]> {
  try {
    return await load();
  } catch {
    return [];
  }
}

/**
 * GET /api/v1/home — everything the app home screen shows: company details,
 * what we do, AI agents vs chatbots, how we work, services, industries,
 * case studies, FAQs and latest posts. Public. The copy is shared with the
 * website home page (src/lib/home-content.ts).
 */
export async function GET(request: Request) {
  try {
    const [site, services, posts, industries, caseStudies, faqs] = await Promise.all([
      siteInfo(),
      getPublishedServices(),
      getFeaturedPosts(5),
      optional(getPublishedIndustries),
      optional(getPublishedCaseStudies),
      optional(getPublishedFaqs),
    ]);

    return apiJson<HomeResponse>(
      request,
      {
        site,
        services: services.map(serviceSummary),
        latestPosts: posts.map(postSummary),
        intro: homeIntro,
        highlights: homeHighlights,
        whatWeDo: { ...whatWeDoIntro, items: whatWeDo },
        agentComparison: chatbotVsAgent,
        process: { ...processIntro, steps: processSteps },
        industries: industries.map((i) => ({
          slug: i.slug,
          title: i.title,
          summary: i.short_description,
          url: `${siteConfig.url}/industries/${i.slug}`,
        })),
        caseStudies: caseStudies.slice(0, 3).map((cs) => ({
          slug: cs.slug,
          title: cs.title,
          client: cs.client,
          industry: cs.industry,
          summary: cs.summary,
          // The website lists case studies on one page (no per-study pages).
          url: `${siteConfig.url}/case-studies`,
        })),
        faqs: faqs.slice(0, 5).map((f) => ({ question: f.question, answer: plainText(f.answer) })),
      },
      200,
      300
    );
  } catch {
    return apiError(request, 500, "server_error", "Could not load content. Please try again.");
  }
}
