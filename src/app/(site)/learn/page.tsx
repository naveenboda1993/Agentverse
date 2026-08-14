import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedLearnArticles, getLearnCategories } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { CtaSection } from "@/components/home/FaqSection";
import { Reveal } from "@/components/animations";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Learning Hub — AI Education",
  description:
    "Understand AI before you buy it. Free, technical, no-hype guides to AI agents, agentic AI, LLMs, RAG, prompt engineering, and AI development.",
  path: "/learn",
});

export default async function LearnPage() {
  const articles = await getPublishedLearnArticles();
  const categories = await getLearnCategories();

  return (
    <>
      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Learning Hub
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">
            Understand AI Before You Buy It
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Definitions, simple explanations, technical depth, examples, and common mistakes — for
            business owners and engineers alike.
          </p>
        </div>
      </section>

      <section className="section pt-10">
        <div className="container-x">
          <div className="mb-10 flex flex-wrap gap-2">
            <Link
              href="/learn"
              className="rounded-full bg-deep px-4 py-1.5 text-sm font-medium text-white"
            >
              All topics
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                href={`/learn?category=${c.replace(/\s+/g, "-")}`}
                className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-muted transition-colors hover:border-deep hover:text-deep"
              >
                {c}
              </Link>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article, i) => (
              <Reveal key={article.id} delay={(i % 3) * 90}>
                <Link
                  href={`/learn/${article.category.replace(/\s+/g, "-")}/${article.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg"
                >
                  <span className="mb-4 inline-flex w-fit rounded-full bg-azure/10 px-3 py-1 text-xs font-semibold text-deep">
                    {article.category}
                  </span>
                  <h2 className="text-lg font-semibold leading-snug text-ink group-hover:text-deep">
                    {article.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                    {article.excerpt}
                  </p>
                  <div className="mt-5 flex items-center gap-3 text-xs text-muted">
                    <span>{article.reading_time} min read</span>
                    <span>·</span>
                    <span>{formatDate(article.published_at)}</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
