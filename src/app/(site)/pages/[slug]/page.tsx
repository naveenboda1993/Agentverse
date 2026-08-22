import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedPageBySlug } from "@/lib/content";
import { redirectIfPathRedirected } from "@/lib/redirects";
import { buildMetadata } from "@/lib/seo";
import { JsonLd, breadcrumbSchema, webPageSchema } from "@/lib/schema";
import { Markdown } from "@/components/Markdown";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);
  if (!page) return {};
  return buildMetadata({
    title: page.seo_title || page.title,
    description: page.meta_description || page.title,
    path: `/pages/${slug}`,
    canonicalUrl: page.canonical_url || undefined,
    images: page.og_image ? [page.og_image] : undefined,
  });
}

export default async function CmsPagePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPublishedPageBySlug(slug);
  if (!page) {
    await redirectIfPathRedirected(`/pages/${slug}`);
    notFound();
  }

  return (
    <>
      <JsonLd
        data={webPageSchema(page.title, page.meta_description || page.title, `/pages/${slug}`)}
      />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: page.title, href: `/pages/${slug}` },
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
                <li className="text-deep">{page.title}</li>
              </ol>
            </nav>
            <h1 className="text-3xl font-bold leading-tight text-ink sm:text-4xl">{page.title}</h1>
          </div>
        </header>

        <div className="section pt-12">
          <div className="container-x max-w-4xl">
            {page.content ? (
              <Markdown>{page.content}</Markdown>
            ) : (
              <p className="text-muted">This page has no content yet.</p>
            )}
          </div>
        </div>
      </article>
    </>
  );
}
