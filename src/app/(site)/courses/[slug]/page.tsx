import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { buildMetadata } from "@/lib/seo";
import { getSessionUser } from "@/lib/auth";
import { getStudent } from "@/lib/student-auth";
import { execute } from "@/lib/db";
import {
  getCourseBySlug,
  getCourseOutline,
  getEnrollment,
  getCompletedLessonIds,
  outlineStats,
  formatMinutes,
  percent,
} from "@/lib/lms/queries";
import { LEVEL_LABEL } from "@/lib/lms/types";
import { Markdown } from "@/components/Markdown";
import { Curriculum } from "@/components/lms/Curriculum";
import { EnrollButton } from "@/components/lms/EnrollButton";
import { CourseThumb } from "@/components/lms/CourseCard";
import { CheckIcon } from "@/components/lms/LessonIcon";
import { JsonLd, breadcrumbSchema } from "@/lib/schema";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ enroll?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course || course.status !== "published") return { title: "Course not found" };
  return buildMetadata({
    title: course.seo_title || `${course.title} — Free Course`,
    description: course.meta_description || course.subtitle || course.title,
    path: `/courses/${course.slug}`,
    images: course.thumbnail_url ? [course.thumbnail_url] : undefined,
  });
}

export default async function CoursePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { enroll } = await searchParams;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const admin = await getSessionUser();
  if (course.status !== "published" && !admin) notFound();

  const student = await getStudent();
  let enrollment = student ? await getEnrollment(student.id, course.id) : null;

  // Coming back from sign-up with ?enroll=1 → enroll straight away.
  if (enroll === "1" && student && !enrollment && course.status === "published") {
    await execute("INSERT IGNORE INTO course_enrollments (student_id, course_id) VALUES (?, ?)", [
      student.id,
      course.id,
    ]);
    enrollment = await getEnrollment(student.id, course.id);
    if (enrollment) redirect(`/courses/${course.slug}/learn`);
  }

  const outline = await getCourseOutline(course.id);
  const stats = outlineStats(outline);
  const completed = enrollment && student ? await getCompletedLessonIds(student.id, course.id) : undefined;
  const progress = completed ? percent(completed.size, stats.lessons) : 0;
  const outcomes = (course.what_you_learn || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const duration = course.duration_label || formatMinutes(stats.minutes);

  const cta = enrollment ? (
    <Link href={`/courses/${course.slug}/learn`} className="btn-primary w-full">
      {enrollment.completed_at ? "Review course" : progress > 0 ? "Continue learning" : "Start learning"}
    </Link>
  ) : (
    <EnrollButton courseId={course.id} slug={course.slug} signedIn={!!student} className="btn-primary w-full" />
  );

  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", href: "/" },
          { name: "Courses", href: "/courses" },
          { name: course.title, href: `/courses/${course.slug}` },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: course.title,
          description: course.meta_description || course.subtitle || course.title,
          url: `${siteConfig.url}/courses/${course.slug}`,
          provider: { "@type": "Organization", name: siteConfig.name, sameAs: siteConfig.url },
          educationalLevel: LEVEL_LABEL[course.level],
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: 0, priceCurrency: "INR", category: "Free" },
          hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: duration || undefined },
        }}
      />

      {course.status !== "published" && (
        <div className="fixed inset-x-0 top-16 z-40 bg-amber-100 py-2 text-center text-sm font-medium text-amber-800 lg:top-[72px]">
          Draft preview — only visible to admins.
        </div>
      )}

      <section className="bg-dark pb-14 pt-32 text-white">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_380px] lg:items-start">
          <div>
            <nav className="mb-5 text-sm text-white/60">
              <Link href="/courses" className="hover:text-white">Courses</Link>
              {course.category && <span> / {course.category}</span>}
            </nav>
            <h1 className="text-3xl font-bold leading-tight sm:text-5xl">{course.title}</h1>
            {course.subtitle && <p className="mt-4 max-w-2xl text-lg text-white/75">{course.subtitle}</p>}
            <div className="mt-6 flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-white/10 px-3.5 py-1.5">{LEVEL_LABEL[course.level]}</span>
              <span className="rounded-full bg-white/10 px-3.5 py-1.5">{stats.lessons} lesson{stats.lessons === 1 ? "" : "s"}</span>
              {duration && <span className="rounded-full bg-white/10 px-3.5 py-1.5">{duration}</span>}
              {stats.videos > 0 && <span className="rounded-full bg-white/10 px-3.5 py-1.5">{stats.videos} video{stats.videos === 1 ? "" : "s"}</span>}
              {stats.quizzes > 0 && <span className="rounded-full bg-white/10 px-3.5 py-1.5">{stats.quizzes} {stats.quizzes === 1 ? "quiz" : "quizzes"}</span>}
              {stats.assignments > 0 && (
                <span className="rounded-full bg-white/10 px-3.5 py-1.5">{stats.assignments} {stats.assignments === 1 ? "task" : "tasks"}</span>
              )}
              {course.certificate_enabled ? (
                <span className="rounded-full bg-white/10 px-3.5 py-1.5">Certificate</span>
              ) : null}
            </div>
            {course.instructor_name && (
              <p className="mt-6 text-sm text-white/60">
                Instructor: <span className="font-medium text-white">{course.instructor_name}</span>
              </p>
            )}
          </div>

          <aside className="overflow-hidden rounded-2xl bg-white text-ink shadow-2xl">
            <CourseThumb src={course.thumbnail_url} title={course.title} />
            <div className="p-6">
              <p className="text-2xl font-bold text-ink">Free</p>
              {enrollment && (
                <div className="mt-3">
                  <div className="h-2 overflow-hidden rounded-full bg-mist">
                    <div className="h-full rounded-full bg-deep" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-muted">{progress}% complete</p>
                </div>
              )}
              <div className="mt-5">{cta}</div>
              {enrollment?.certificate_code && (
                <Link
                  href={`/certificates/${enrollment.certificate_code}`}
                  className="btn-outline mt-3 w-full"
                >
                  View certificate
                </Link>
              )}
              <ul className="mt-5 space-y-2 text-sm text-muted">
                <li>✓ Learn at your own pace</li>
                <li>✓ Quizzes and hands-on tasks</li>
                {course.certificate_enabled ? <li>✓ Certificate of completion</li> : null}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <div className="min-w-0 max-w-4xl space-y-12">
            {outcomes.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-7">
                <h2 className="mb-5 text-xl font-semibold text-ink">What you&apos;ll learn</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {outcomes.map((o) => (
                    <li key={o} className="flex gap-2.5 text-sm text-ink">
                      <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h2 className="mb-5 text-xl font-semibold text-ink">Course content</h2>
              <Curriculum slug={course.slug} outline={outline} completed={completed} canOpenAll={!!enrollment || !!admin} />
            </div>

            {course.description && (
              <div>
                <h2 className="mb-4 text-xl font-semibold text-ink">About this course</h2>
                <Markdown>{course.description}</Markdown>
              </div>
            )}

            {course.instructor_name && (
              <div className="rounded-2xl border border-line bg-mist p-7">
                <h2 className="text-xl font-semibold text-ink">Your instructor</h2>
                <p className="mt-3 font-semibold text-deep">{course.instructor_name}</p>
                {course.instructor_bio && <p className="mt-2 text-sm leading-relaxed text-muted">{course.instructor_bio}</p>}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
