import Link from "next/link";
import {
  getPublishedCaseStudies,
  getPublishedLearnArticles,
  getFeaturedPosts,
} from "@/lib/content";
import { formatDate } from "@/lib/utils";
import { resolveAuthor } from "@/lib/site";
import { Reveal } from "../animations";
import { SectionHeading } from "../ui";

export async function CaseStudiesPreview() {
  const caseStudies = await getPublishedCaseStudies();
  if (!caseStudies.length) return null;

  return (
    <section className="section bg-mist">
      <div className="container-x">
        <SectionHeading
          eyebrow="Case Studies"
          title="Real Projects, Measured Results"
          description="How we apply AI and software engineering to real business problems. Only verified, measured outcomes are published."
        />
        <div className="grid gap-6 lg:grid-cols-2">
          {caseStudies.slice(0, 2).map((cs, i) => (
            <Reveal key={cs.id} delay={i * 100}>
              <Link
                href={`/case-studies#${cs.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-line bg-white p-8 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg"
              >
                <div className="mb-4 flex items-center gap-3 text-xs text-muted">
                  <span className="rounded-full bg-mist px-3 py-1 font-semibold text-deep">
                    {cs.industry}
                  </span>
                  {cs.published_at && <span>{formatDate(cs.published_at)}</span>}
                </div>
                <h3 className="text-xl font-semibold text-ink">{cs.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{cs.summary}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-deep">
                  Read case study
                  <svg
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 10a.75.75 0 01.75-.75h10.6L10.3 5.1a.75.75 0 111.06-1.06l5.5 5.5a.75.75 0 010 1.06l-5.5 5.5a.75.75 0 01-1.06-1.06l4.05-4.05H3.75A.75.75 0 013 10z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function LearnPreview() {
  const articles = await getPublishedLearnArticles();
  if (!articles.length) return null;

  return (
    <section className="section">
      <div className="container-x">
        <SectionHeading
          eyebrow="Learning Hub"
          title="Understand AI, Before You Buy It"
          description="Clear, technical, no-hype guides to AI agents, RAG, agentic AI, and everything in between."
        />
        <div className="grid gap-6 md:grid-cols-3">
          {articles.slice(0, 3).map((article, i) => (
            <Reveal key={article.id} delay={i * 100}>
              <Link
                href={`/learn/${article.category.replace(/\s+/g, "-")}/${article.slug}`}
                className="group flex h-full flex-col rounded-2xl border border-line bg-white p-7 transition-all duration-300 hover:-translate-y-1 hover:border-azure hover:shadow-lg"
              >
                <span className="mb-4 inline-flex w-fit rounded-full bg-azure/10 px-3 py-1 text-xs font-semibold text-deep">
                  {article.category}
                </span>
                <h3 className="text-lg font-semibold leading-snug text-ink group-hover:text-deep">
                  {article.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{article.excerpt}</p>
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
  );
}

export async function BlogPreview() {
  const posts = await getFeaturedPosts(3);
  if (!posts.length) return null;

  return (
    <section className="section bg-mist">
      <div className="container-x">
        <SectionHeading
          eyebrow="Insights"
          title="Latest From the Blog"
          description="Practical articles on AI agents, automation, and building AI applications."
        />
        <div className="grid gap-6 md:grid-cols-3">
          {posts.map((post, i) => (
            <Reveal key={post.id} delay={i * 100}>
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
                <h3 className="text-lg font-semibold leading-snug text-ink group-hover:text-deep">
                  {post.title}
                </h3>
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
        <div className="mt-10 text-center">
          <Link href="/blog" className="btn-outline">
            View all articles
          </Link>
        </div>
      </div>
    </section>
  );
}
