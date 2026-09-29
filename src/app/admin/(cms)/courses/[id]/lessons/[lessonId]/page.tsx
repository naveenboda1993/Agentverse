import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { getLesson, getLessonResources, getQuizQuestions } from "@/lib/lms/queries";
import { LessonEditor } from "@/components/admin/lms/LessonEditor";
import { ResourceManager } from "@/components/admin/lms/ResourceManager";

export const dynamic = "force-dynamic";

export default async function EditLessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }) {
  await requireAdmin();
  const { id, lessonId } = await params;
  const courseId = Number(id) || 0;
  const course = await queryOne<{ id: number; title: string; slug: string }>(
    "SELECT id, title, slug FROM courses WHERE id = ?",
    [courseId]
  );
  const lesson = course ? await getLesson(course.id, Number(lessonId) || 0) : null;
  if (!course || !lesson) notFound();

  const [modules, questions, resources] = await Promise.all([
    query<{ id: number; title: string }>("SELECT id, title FROM course_modules WHERE course_id = ? ORDER BY sort_order, id", [course.id]),
    getQuizQuestions(lesson.id),
    getLessonResources(lesson.id),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href={`/admin/courses/${course.id}`} className="text-sm font-medium text-deep hover:underline">
            ← {course.title}
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-ink">Edit lesson</h1>
        </div>
        <Link href={`/courses/${course.slug}/learn/${lesson.id}`} target="_blank" className="btn-outline">
          Preview lesson ↗
        </Link>
      </div>
      <LessonEditor key={`${lesson.id}-${questions.length}`} courseId={course.id} lesson={lesson} modules={modules} questions={questions} />
      <ResourceManager lessonId={lesson.id} resources={resources} />
    </div>
  );
}
