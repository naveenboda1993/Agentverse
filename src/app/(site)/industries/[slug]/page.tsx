import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getIndustryBySlug, getPublishedIndustries, getPublishedFaqs } from "@/lib/content";
import { redirectIfPathRedirected } from "@/lib/redirects";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema, faqPageSchema } from "@/lib/schema";
import { industrySeo, siteConfig } from "@/lib/site";
import { Markdown } from "@/components/Markdown";
import { FaqAccordion } from "@/components/FaqAccordion";
import { Button } from "@/components/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const industry = await getIndustryBySlug(slug);
  if (!industry) return {};
  const seo = industrySeo[slug];
  const title = industry.seo_title || seo?.title || `${industry.title} AI Solutions`;
  const description = industry.meta_description || seo?.description || industry.short_description;
  return buildMetadata({
    title,
    description,
    path: `/industries/${slug}`,
    canonicalUrl: industry.canonical_url || undefined,
    images: industry.og_image ? [industry.og_image] : undefined,
  });
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = await getIndustryBySlug(slug);
  if (!industry) {
    await redirectIfPathRedirected(`/industries/${slug}`);
    notFound();
  }

  const industries = await getPublishedIndustries();
  const others = industries.filter((i) => i.slug !== slug).slice(0, 5);
  const faqs = await getPublishedFaqs();
  const industryFaqs = faqs.filter((f) =>
    f.category.toLowerCase().includes(industry.title.toLowerCase())
  );

  const heading = industrySeo[slug]?.h1 || `AI Solutions for ${industry.title}`;
  const { city, region, countryName } = siteConfig.location;

  return (
    <>
      {industryFaqs.length > 0 && (
        <JsonLd
          data={faqPageSchema(industryFaqs.map((f) => ({ question: f.question, answer: f.answer })))}
        />
      )}
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Industries", href: "/industries" },
          { name: industry.title, href: `/industries/${slug}` },
        ])}
      />

      <section className="bg-mist pb-14 pt-32">
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-deep">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/industries" className="hover:text-deep">
                  Industries
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-deep">
                {industry.title}
              </li>
            </ol>
          </nav>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">{heading}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">{industry.short_description}</p>
          <p className="mt-3 max-w-2xl text-base text-muted">
            We build these solutions from {city}, {region}, for {industry.title.toLowerCase()}{" "}
            businesses across {countryName} and worldwide.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Markdown>{industry.description}</Markdown>

            {industryFaqs.length > 0 && (
              <div className="mt-12">
                <h2 className="mb-6 text-2xl font-bold text-ink">Frequently asked questions</h2>
                <FaqAccordion
                  items={industryFaqs.map((f) => ({ question: f.question, answer: f.answer }))}
                />
              </div>
            )}
          </div>
          <aside className="space-y-6">
            <div className="rounded-2xl border border-line bg-white p-7">
              <h2 className="text-lg font-semibold text-ink">
                Automate your {industry.title.toLowerCase()} workflows
              </h2>
              <p className="mt-2 text-sm text-muted">
                Share the process you want to improve and we will map an AI solution to it.
              </p>
              <Button href="/contact" className="mt-5 w-full">
                Discuss Your Project
              </Button>
            </div>
            <div className="rounded-2xl border border-line bg-white p-7">
              <h2 className="text-lg font-semibold text-ink">Other industries</h2>
              <ul className="mt-3 space-y-2.5">
                {others.map((i) => (
                  <li key={i.id}>
                    <Link
                      href={`/industries/${i.slug}`}
                      className="text-sm font-medium text-deep hover:underline"
                    >
                      {i.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
