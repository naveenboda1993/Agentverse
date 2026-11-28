import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedPosts, getCategories, getTags } from "@/lib/content";
import { buildMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/utils";
import { resolveAuthor } from "@/lib/site";
import { CtaSection } from "@/components/home/FaqSection";
import { Reveal } from "@/components/animations";

export const dynamic = "force-dynamic";

const PER_PAGE = 9;

export const metadata: Metadata = buildMetadata({
  title: "Blog — AI Agents, Automation & AI Development",
  description:
    "Practical articles on AI agents, AI assistants, business automation, RAG, and building AI applications with modern software.",
  path: "/blog",
});

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string; q?: string; page?: string }>;
}) {
  const { category, tag, q, page } = await searchParams;
  const currentPage = Math.max(1, Number(page) || 1);
  const posts = await getPublishedPosts();
  const categories = await getCategories();
  const tags = await getTags();

  const filtered = posts.filter((p) => {
    if (category && p.category_slug !== category) return false;
    if (tag && !p.tags.some((t) => t.toLowerCase().replace(/\s+/g, "-") === tag.toLowerCase()))
      return false;
    if (q && !(p.title + p.excerpt).toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginated = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  function pageHref(p: number) {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (tag) params.set("tag", tag);
    if (q) params.set("q", q);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return `/blog${qs ? `?${qs}` : ""}`;
  }

  return (
    <>
      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            Insights
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">The AgentVerse Blog</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Clear, practical articles on AI agents, automation, and building AI applications —
            written for business owners and engineers.
          </p>
        </div>
      </section>

      <section className="section pt-10">
        <div className="container-x">
          <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-wrap gap-2">
              <Link
                href="/blog"
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  !category && !tag
                    ? "bg-deep text-white"
                    : "border border-line bg-white text-muted hover:border-deep hover:text-deep"
                }`}
              >
                All
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/blog?category=${c.slug}`}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    category === c.slug
                      ? "bg-deep text-white"
                      : "border border-line bg-white text-muted hover:border-deep hover:text-deep"
                  }`}
                >
                  {c.name}
                </Link>
              ))}
            </div>
            <form action="/blog" method="get" className="flex w-full max-w-xs gap-2">
              {category && <input type="hidden" name="category" value={category} />}
              {tag && <input type="hidden" name="tag" value={tag} />}
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="Search articles…"
                aria-label="Search articles"
                className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-muted"
              />
              <button type="submit" className="btn-primary px-4 py-2.5">
                Search
              </button>
            </form>
          </div>

          {filtered.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center">
              <p className="text-lg font-semibold text-ink">No articles found</p>
              <p className="mt-2 text-sm text-muted">Try a different category or search term.</p>
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginated.map((post, i) => (
              <Reveal key={post.id} delay={(i % 3) * 80}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg"
                >
                  <div className="mb-4 flex items-center gap-3 text-xs text-muted">
                    <span className="rounded-full bg-mist px-3 py-1 font-semibold text-deep">
                      {post.category}
                    </span>
                    <span>{formatDate(post.published_at)}</span>
                  </div>
                  <h2 className="text-lg font-semibold leading-snug text-ink group-hover:text-deep">
                    {post.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{post.excerpt}</p>
                  <div className="mt-5 flex items-center gap-3 text-xs text-muted">
                    <span>By {resolveAuthor(post.author).name}</span>
                    <span>·</span>
                    <span>{post.reading_time} min read</span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-2" aria-label="Blog pagination">
              {safePage > 1 && (
                <Link
                  href={pageHref(safePage - 1)}
                  className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-deep hover:text-deep"
                >
                  ← Previous
                </Link>
              )}
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  href={pageHref(p)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    p === safePage
                      ? "bg-deep text-white"
                      : "border border-line bg-white text-ink hover:border-deep hover:text-deep"
                  }`}
                >
                  {p}
                </Link>
              ))}
              {safePage < totalPages && (
                <Link
                  href={pageHref(safePage + 1)}
                  className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-deep hover:text-deep"
                >
                  Next →
                </Link>
              )}
            </nav>
          )}

          <div className="mt-10">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted">
              Popular topics
            </h2>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => (
                <Link
                  key={t.slug}
                  href={`/blog?tag=${t.slug}`}
                  className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-muted transition-colors hover:border-deep hover:text-deep"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CtaSection />
    </>
  );
}
