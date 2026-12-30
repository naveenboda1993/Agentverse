import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPostBySlug, getRelatedPosts } from "@/lib/content";
import { redirectIfPathRedirected } from "@/lib/redirects";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, blogPostingSchema, breadcrumbSchema } from "@/lib/schema";
import { formatDate } from "@/lib/utils";
import { Markdown } from "@/components/Markdown";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { SocialShare } from "@/components/blog/SocialShare";
import { CtaSection } from "@/components/home/FaqSection";
import { siteConfig, resolveAuthor } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return buildMetadata({
    title: post.seo_title || post.title,
    description: post.meta_description || post.excerpt || post.title,
    path: `/blog/${slug}`,
    canonicalUrl: post.canonical_url || undefined,
    type: "article",
    publishedTime: post.published_at ? new Date(post.published_at).toISOString() : undefined,
    modifiedTime: post.updated_at ? new Date(post.updated_at).toISOString() : undefined,
    images: post.og_image ? [post.og_image] : post.featured_image ? [post.featured_image] : undefined,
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

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    await redirectIfPathRedirected(`/blog/${slug}`);
    notFound();
  }

  const related = await getRelatedPosts(post);
  const headings = extractHeadings(post.content);
  const url = `${siteConfig.url}/blog/${slug}`;
  const author = resolveAuthor(post.author);

  return (
    <>
      <JsonLd
        data={blogPostingSchema({
          title: post.title,
          description: post.excerpt || post.title,
          path: `/blog/${slug}`,
          publishedTime: post.published_at ? new Date(post.published_at).toISOString() : undefined,
          modifiedTime: post.updated_at ? new Date(post.updated_at).toISOString() : undefined,
          author: author.name,
          authorBio: author.bio,
          authorUrl: author.url,
          image: post.featured_image,
        })}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Blog", href: "/blog" },
          { name: post.title, href: `/blog/${slug}` },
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
                  <Link href="/blog" className="hover:text-deep">
                    Blog
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="max-w-[16rem] truncate text-deep">
                  {post.title}
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="rounded-full bg-deep px-3 py-1 text-xs font-semibold text-white">
                {post.category}
              </span>
              <span className="text-muted">{formatDate(post.published_at)}</span>
              <span className="text-muted">·</span>
              <span className="text-muted">{post.reading_time} min read</span>
              <span className="text-muted">·</span>
              <span className="text-muted">By {author.name}</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold leading-tight text-ink sm:text-4xl lg:text-[2.6rem]">
              {post.title}
            </h1>
            {post.excerpt && (
              <p className="mt-4 text-lg leading-relaxed text-muted">{post.excerpt}</p>
            )}
          </div>
        </header>

        <div className="section pt-12">
          <div className="container-x grid gap-10 lg:grid-cols-[240px_1fr]">
            <aside className="order-2 lg:order-1">
              <div className="sticky top-24 space-y-6">
                <TableOfContents headings={headings} />
                <SocialShare url={url} title={post.title} />
              </div>
            </aside>
            <div className="order-1 min-w-0 max-w-3xl lg:order-2">
              <Markdown>{post.content}</Markdown>

              {post.tags.length > 0 && (
                <div className="mt-8 flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog?tag=${tag.toLowerCase().replace(/\s+/g, "-")}`}
                      className="rounded-full border border-line bg-white px-3.5 py-1 text-sm text-muted transition-colors hover:border-deep hover:text-deep"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}

              {author.bio && (
                <div className="mt-10 flex items-start gap-4 rounded-2xl border border-line bg-mist p-6">
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-deep text-lg font-semibold text-white"
                    aria-hidden="true"
                  >
                    {author.name
                      .split(/\s+/)
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">About {author.name}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{author.bio}</p>
                  </div>
                </div>
              )}

              <div className="mt-10 border-t border-line pt-8">
                <SocialShare url={url} title={post.title} />
              </div>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="section bg-mist pt-16">
          <div className="container-x">
            <h2 className="mb-8 text-2xl font-bold text-ink">Related articles</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  href={`/blog/${r.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg"
                >
                  <span className="mb-3 text-xs text-muted">{r.category}</span>
                  <h3 className="text-base font-semibold leading-snug text-ink group-hover:text-deep">
                    {r.title}
                  </h3>
                  <span className="mt-3 text-xs text-muted">{r.reading_time} min read</span>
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
