import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CourseForm } from "@/components/admin/lms/CourseForm";

export const dynamic = "force-dynamic";

export default async function NewCoursePage() {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/courses" className="text-sm font-medium text-deep hover:underline">
          ← Back to courses
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Course</h1>
        <p className="mt-1 text-sm text-muted">Save the details first — then add modules and lessons.</p>
      </div>
      <CourseForm />
    </div>
  );
}
