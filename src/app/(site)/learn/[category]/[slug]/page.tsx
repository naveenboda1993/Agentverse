import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLearnArticleBySlug, getPublishedLearnArticles } from "@/lib/content";
import { redirectIfPathRedirected } from "@/lib/redirects";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { formatDate } from "@/lib/utils";
import { Markdown } from "@/components/Markdown";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { CtaSection } from "@/components/home/FaqSection";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}): Promise<Metadata> {
  const { category, slug } = await params;
  const article = await getLearnArticleBySlug(slug);
  if (!article) return {};
  return buildMetadata({
    title: article.seo_title || article.title,
    description: article.meta_description || article.excerpt || article.title,
    path: `/learn/${category}/${slug}`,
    canonicalUrl: article.canonical_url || undefined,
    type: "article",
    images: article.og_image ? [article.og_image] : undefined,
  });
}

function extractHeadings(markdown: string) {
  const lines = markdown.split("\n");
  const headings: { id: string; text: string; level: number }[] = [];
  for (const line of lines) {
    const match = line.match(/^(#{2,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const text = match[2].replace(/\*\*/g, "").trim();
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
      headings.push({ id, text, level });
    }
  }
  return headings;
}

export default async function LearnArticlePage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const article = await getLearnArticleBySlug(slug);
  if (!article) {
    await redirectIfPathRedirected(`/learn/${category}/${slug}`);
    notFound();
  }

  const related = (await getPublishedLearnArticles()).filter((a) => a.slug !== slug).slice(0, 3);
  const headings = extractHeadings(article.content);

  return (
    <>
      <JsonLd
        data={webPageSchema(
          article.title,
          article.excerpt || article.title,
          `/learn/${category}/${slug}`
        )}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Learning Hub", href: "/learn" },
          { name: article.category, href: `/learn?category=${category}` },
          { name: article.title, href: `/learn/${category}/${slug}` },
        ])}
      />

      <article>
        <header className="bg-mist pb-10 pt-32">
          <div className="container-x max-w-4xl">
            <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
              <ol className="flex flex-wrap items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-deep">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/learn" className="hover:text-deep">
                    Learning Hub
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-deep">{article.category}</li>
              </ol>
            </nav>
            <div className="flex items-center gap-3 text-sm">
              <span className="rounded-full bg-azure/10 px-3 py-1 text-xs font-semibold text-deep">
                {article.category}
              </span>
              <span className="text-muted">{formatDate(article.published_at)}</span>
              <span className="text-muted">·</span>
              <span className="text-muted">{article.reading_time} min read</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold leading-tight text-ink sm:text-4xl">
              {article.title}
            </h1>
            {article.excerpt && (
              <p className="mt-4 text-lg leading-relaxed text-muted">{article.excerpt}</p>
            )}
          </div>
        </header>

        <div className="section pt-12">
          <div className="container-x grid gap-10 lg:grid-cols-[240px_1fr]">
            <aside className="order-2 lg:order-1">
              <div className="sticky top-24">
                <TableOfContents headings={headings} />
              </div>
            </aside>
            <div className="order-1 max-w-3xl lg:order-2">
              <Markdown>{article.content}</Markdown>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="section bg-mist pt-16">
          <div className="container-x">
            <h2 className="mb-8 text-2xl font-bold text-ink">Keep learning</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/learn/${r.category.replace(/\s+/g, "-")}/${r.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg"
                >
                  <span className="mb-3 text-xs text-muted">{r.category}</span>
                  <h3 className="text-base font-semibold leading-snug text-ink group-hover:text-deep">
                    {r.title}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaSection />
    </>
  );
}
