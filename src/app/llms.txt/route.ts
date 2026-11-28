import { siteConfig, serviceSeo } from "@/lib/site";
import { getPublishedServices, getPublishedIndustries, getPublishedPosts } from "@/lib/content";

// Plain-text summary for AI search tools (ChatGPT, Perplexity, Gemini). See https://llmstxt.org
export const dynamic = "force-dynamic";

export async function GET() {
  const base = siteConfig.url;
  const { city, region, countryName } = siteConfig.location;

  const [services, industries, posts] = await Promise.all([
    getPublishedServices().catch(() => []),
    getPublishedIndustries().catch(() => []),
    getPublishedPosts().catch(() => []),
  ]);

  const serviceLines = services.length
    ? services.map(
        (s) =>
          `- [${serviceSeo[s.slug]?.h1 || s.title}](${base}/services/${s.slug}): ${s.short_description}`
      )
    : Object.entries(serviceSeo).map(([slug, s]) => `- [${s.h1}](${base}/services/${slug})`);

  const lines = [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.name} (AgentVerse) is an AI agent, AI chatbot and business automation company based in ${city}, ${region}, ${countryName}. We also build custom web, mobile and SaaS software, and serve clients across India and worldwide.`,
    "",
    `- Location: ${city}, ${region}, ${countryName}`,
    `- Email: ${siteConfig.email}`,
    `- Website: ${base}`,
    `- LinkedIn: ${siteConfig.social.linkedin}`,
    "",
    "## Services",
    ...serviceLines,
    "",
    ...(industries.length
      ? [
          "## Industries",
          ...industries.map((i) => `- [${i.title}](${base}/industries/${i.slug})`),
          "",
        ]
      : []),
    "## Key pages",
    `- [About](${base}/about): who we are and how we work`,
    `- [Contact](${base}/contact): book a free consultation`,
    `- [Case studies](${base}/case-studies)`,
    `- [FAQ](${base}/faq)`,
    `- [Blog](${base}/blog)`,
    "",
    ...(posts.length
      ? [
          "## Recent articles",
          ...posts.slice(0, 10).map((p) => `- [${p.title}](${base}/blog/${p.slug})`),
          "",
        ]
      : []),
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
