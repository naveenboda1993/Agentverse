import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedServices, getServiceBySlug } from "@/lib/content";
import { redirectIfPathRedirected } from "@/lib/redirects";
import { buildMetadata } from "@/lib/seo";
import { serviceSeo } from "@/lib/site";
import { JsonLd, breadcrumbSchema, serviceSchema } from "@/lib/schema";
import { Markdown } from "@/components/Markdown";
import { Button } from "@/components/ui";
import Link from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) return {};
  const seo = serviceSeo[slug];
  const title = service.seo_title || seo?.title || service.title;
  const description = service.meta_description || seo?.description || service.short_description;
  return buildMetadata({
    title,
    description,
    path: `/services/${slug}`,
    canonicalUrl: service.canonical_url || undefined,
    images: service.og_image ? [service.og_image] : undefined,
  });
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) {
    await redirectIfPathRedirected(`/services/${slug}`);
    notFound();
  }

  const services = await getPublishedServices();
  const others = services.filter((s) => s.slug !== slug).slice(0, 4);
  const heading = serviceSeo[slug]?.h1 || service.title;

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Solutions", href: "/services" },
          { name: service.title, href: `/services/${slug}` },
        ])}
      />
      <JsonLd data={serviceSchema(heading, service.short_description, `/services/${slug}`)} />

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
                <Link href="/services" className="hover:text-deep">
                  Solutions
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-deep">
                {service.title}
              </li>
            </ol>
          </nav>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">{heading}</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">{service.short_description}</p>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Markdown>{service.description}</Markdown>
          </div>
          <aside className="space-y-6">
            <div className="rounded-2xl border border-line bg-white p-7">
              <h2 className="text-lg font-semibold text-ink">Start a project</h2>
              <p className="mt-2 text-sm text-muted">
                Tell us about your workflow. We will recommend the right AI solution for your
                business. Based in Hyderabad, we work with clients across India and worldwide.
              </p>
              <Button href="/contact" className="mt-5 w-full">
                Discuss Your Project
              </Button>
            </div>
            <div className="rounded-2xl border border-line bg-white p-7">
              <h2 className="text-lg font-semibold text-ink">Related solutions</h2>
              <ul className="mt-3 space-y-2.5">
                {others.map((s) => (
                  <li key={s.id}>
                    <Link
                      href={`/services/${s.slug}`}
                      className="text-sm font-medium text-deep hover:underline"
                    >
                      {s.title}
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
