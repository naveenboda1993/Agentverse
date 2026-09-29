import type { Metadata } from "next";
import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { requireStudent } from "@/lib/student-auth";
import { getStudentCourses, percent } from "@/lib/lms/queries";
import { CourseCard } from "@/components/lms/CourseCard";
import { StudentLogoutButton } from "@/components/lms/StudentLogoutButton";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildMetadata({
  title: "My Learning",
  description: "Your enrolled courses, progress and certificates.",
  path: "/dashboard",
  noindex: true,
});

export default async function DashboardPage() {
  const student = await requireStudent("/dashboard");
  const courses = await getStudentCourses(student.id);
  const inProgress = courses.filter((c) => !c.completed_at);
  const completed = courses.filter((c) => c.completed_at);

  return (
    <>
      <section className="bg-mist pb-10 pt-32">
        <div className="container-x flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-deep">
              My Learning
            </p>
            <h1 className="text-3xl font-bold text-ink sm:text-4xl">Hi {student.name.split(" ")[0]}</h1>
            <p className="mt-2 text-muted">
              {courses.length === 0
                ? "You haven't enrolled in a course yet."
                : `${inProgress.length} in progress · ${completed.length} completed`}
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/courses" className="btn-primary">
              Browse courses
            </Link>
            <StudentLogoutButton />
          </div>
        </div>
      </section>

      <section className="section pt-10">
        <div className="container-x space-y-14">
          {courses.length === 0 && (
            <div className="rounded-2xl border border-line bg-white p-12 text-center">
              <p className="text-lg font-semibold text-ink">Start your first course</p>
              <p className="mt-2 text-sm text-muted">All AgentVerse courses are free.</p>
              <Link href="/courses" className="btn-primary mt-6">
                Explore courses
              </Link>
            </div>
          )}

          {inProgress.length > 0 && (
            <div>
              <h2 className="mb-6 text-xl font-semibold text-ink">Continue learning</h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {inProgress.map((c) => (
                  <CourseCard
                    key={c.id}
                    course={c}
                    href={`/courses/${c.slug}/learn${c.last_lesson_id ? `/${c.last_lesson_id}` : ""}`}
                    progress={percent(c.done_count, c.lesson_count)}
                  />
                ))}
              </div>
            </div>
          )}

          {completed.length > 0 && (
            <div>
              <h2 className="mb-6 text-xl font-semibold text-ink">Completed</h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {completed.map((c) => (
                  <CourseCard
                    key={c.id}
                    course={c}
                    progress={100}
                    footer={
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-muted">Completed {formatDate(c.completed_at)}</span>
                        {c.certificate_code && (
                          <Link href={`/certificates/${c.certificate_code}`} className="font-semibold text-deep hover:underline">
                            View certificate →
                          </Link>
                        )}
                      </div>
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
