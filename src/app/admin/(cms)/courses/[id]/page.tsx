import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { getCourseOutline } from "@/lib/lms/queries";
import type { Course } from "@/lib/lms/types";
import { CourseForm } from "@/components/admin/lms/CourseForm";
import { CurriculumBuilder } from "@/components/admin/lms/CurriculumBuilder";

export const dynamic = "force-dynamic";

export default async function EditCoursePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const { tab = "curriculum" } = await searchParams;
  const course = await queryOne<Course>("SELECT * FROM courses WHERE id = ?", [Number(id) || 0]);
  if (!course) notFound();
  const outline = await getCourseOutline(course.id);
  const orderKey = outline.map((m) => `${m.id}:${m.title}:${m.lessons.map((l) => `${l.id}.${l.title}.${l.lesson_type}.${l.is_preview}`).join(",")}`).join("|");

  const tabCls = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-medium ${active ? "bg-deep text-white" : "text-muted hover:bg-white hover:text-ink"}`;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/admin/courses" className="text-sm font-medium text-deep hover:underline">
            ← Back to courses
          </Link>
          <h1 className="mt-1 text-2xl font-semibold text-ink">{course.title}</h1>
          <p className="mt-1 text-sm text-muted">
            <span className={`badge mr-2 ${course.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
              {course.status}
            </span>
            /courses/{course.slug}
          </p>
        </div>
        <Link href={`/courses/${course.slug}`} target="_blank" className="btn-outline">
          Preview course ↗
        </Link>
      </div>

      <div className="mb-6 flex gap-2">
        <Link href={`/admin/courses/${course.id}?tab=curriculum`} className={tabCls(tab === "curriculum")}>
          Curriculum
        </Link>
        <Link href={`/admin/courses/${course.id}?tab=details`} className={tabCls(tab === "details")}>
          Course details
        </Link>
      </div>

      {tab === "details" ? (
        <CourseForm course={course} />
      ) : (
        <CurriculumBuilder key={orderKey} courseId={course.id} outline={outline} />
      )}
    </div>
  );
}
