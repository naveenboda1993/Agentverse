import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getStudent, requireStudent } from "@/lib/student-auth";
import {
  getCourseBySlug,
  getCourseOutline,
  getEnrollment,
  getCompletedLessonIds,
  flattenOutline,
} from "@/lib/lms/queries";

export const dynamic = "force-dynamic";

/** /courses/<slug>/learn → resume where the learner left off. */
export default async function ResumeCoursePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();

  const lessons = flattenOutline(await getCourseOutline(course.id));
  if (lessons.length === 0) redirect(`/courses/${slug}`);

  const signedIn = await getStudent();
  const existing = signedIn && course.status === "published" ? await getEnrollment(signedIn.id, course.id) : null;
  if (!existing) {
    // CMS users can walk through any course (including drafts) without enrolling.
    if (await getSessionUser()) redirect(`/courses/${slug}/learn/${lessons[0].id}`);
    if (course.status !== "published") notFound();
  }

  const student = signedIn ?? (await requireStudent(`/courses/${slug}/learn`));
  const enrollment = existing ?? (await getEnrollment(student.id, course.id));
  if (!enrollment) redirect(`/courses/${slug}`);

  const done = await getCompletedLessonIds(student.id, course.id);
  const last = enrollment.last_lesson_id && lessons.find((l) => l.id === enrollment.last_lesson_id);
  const target = (last && !done.has(last.id) && last) || lessons.find((l) => !done.has(l.id)) || last || lessons[0];
  redirect(`/courses/${slug}/learn/${target.id}`);
}
