import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { getPublishedCourses } from "@/lib/lms/queries";
import { LEVEL_LABEL, type CourseLevel } from "@/lib/lms/types";
import { CourseCard } from "@/components/lms/CourseCard";
import { Reveal } from "@/components/animations";
import { CtaSection } from "@/components/home/FaqSection";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "Free AI Courses — AgentVerse Academy",
  description:
    "Free, practical courses on AI agents, automation and generative AI with recorded video lessons, readings, quizzes, hands-on tasks and certificates.",
  path: "/courses",
});

const chip = (active: boolean) =>
  `rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
    active ? "bg-deep text-white" : "border border-line bg-white text-muted hover:border-deep hover:text-deep"
  }`;

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; level?: string }>;
}) {
  const { category, level } = await searchParams;
  const courses = await getPublishedCourses();
  const categories = Array.from(new Set(courses.map((c) => c.category).filter((c): c is string => !!c)));
  const filtered = courses.filter(
    (c) => (!category || c.category === category) && (!level || c.level === level)
  );

  const href = (params: { category?: string; level?: string }) => {
    const q = new URLSearchParams();
    if (params.category) q.set("category", params.category);
    if (params.level) q.set("level", params.level);
    const s = q.toString();
    return `/courses${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Courses", href: "/courses" },
        ])}
      />
      {courses.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            itemListElement: courses.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Course",
                name: c.title,
                description: c.subtitle || c.title,
                url: `${siteConfig.url}/courses/${c.slug}`,
                provider: { "@type": "Organization", name: siteConfig.name, sameAs: siteConfig.url },
                offers: { "@type": "Offer", price: 0, priceCurrency: "INR", category: "Free" },
              },
            })),
          }}
        />
      )}

      <section className="bg-mist pb-12 pt-32">
        <div className="container-x">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
            AgentVerse Academy
          </p>
          <h1 className="max-w-3xl text-4xl font-bold text-ink sm:text-5xl">Learn to build with AI</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Free, practical courses with recorded video lessons, readings, quizzes and hands-on tasks
            reviewed by our team. Finish a course to earn a verifiable certificate.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm text-muted">
            {["Recorded video lessons", "Quizzes & tasks", "Certificates", "100% free"].map((t) => (
              <span key={t} className="rounded-full border border-line bg-white px-3.5 py-1.5">
                ✓ {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="section pt-10">
        <div className="container-x">
          {courses.length > 0 && (
            <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                <Link href={href({ level })} className={chip(!category)}>
                  All topics
                </Link>
                {categories.map((c) => (
                  <Link key={c} href={href({ category: c, level })} className={chip(category === c)}>
                    {c}
                  </Link>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(LEVEL_LABEL) as CourseLevel[]).map((l) => (
                  <Link
                    key={l}
                    href={href({ category, level: level === l ? undefined : l })}
                    className={chip(level === l)}
                  >
                    {LEVEL_LABEL[l]}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-line bg-white p-12 text-center">
              <p className="text-lg font-semibold text-ink">
                {courses.length === 0 ? "New courses are coming soon" : "No courses match these filters"}
              </p>
              <p className="mt-2 text-sm text-muted">
                {courses.length === 0
                  ? "Create a free account now and we'll have your first course ready shortly."
                  : "Try another topic or level."}
              </p>
              {courses.length === 0 && (
                <Link href="/register" className="btn-primary mt-6">
                  Create free account
                </Link>
              )}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((course, i) => (
                <Reveal key={course.id} delay={(i % 3) * 80}>
                  <CourseCard course={course} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      <CtaSection />
    </>
  );
}
