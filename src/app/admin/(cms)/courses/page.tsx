import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { DeleteButton } from "@/components/admin/DeleteButton";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  title: string;
  slug: string;
  status: string;
  is_featured: number;
  lessons: number;
  enrolled: number;
  completed: number;
};

export default async function AdminCoursesPage() {
  const user = await requireAdmin();
  const courses = await query<Row>(
    `SELECT c.id, c.title, c.slug, c.status, c.is_featured,
            (SELECT COUNT(*) FROM course_lessons l WHERE l.course_id = c.id) AS lessons,
            (SELECT COUNT(*) FROM course_enrollments e WHERE e.course_id = c.id) AS enrolled,
            (SELECT COUNT(*) FROM course_enrollments e WHERE e.course_id = c.id AND e.completed_at IS NOT NULL) AS completed
     FROM courses c ORDER BY c.sort_order, c.id DESC`
  ).catch(() => null);

  if (!courses) {
    return (
      <div className="card max-w-2xl p-8">
        <h1 className="text-xl font-semibold text-ink">Courses (LMS) not set up yet</h1>
        <p className="mt-2 text-sm text-muted">
          The LMS database tables are missing. Open <Link href="/setup" className="font-medium text-deep underline">Database Setup</Link>{" "}
          and click <strong>Run all pending</strong> to install them (your existing content is not touched).
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Courses</h1>
          <p className="mt-1 text-sm text-muted">{courses.length} courses · learners enroll for free at /courses</p>
        </div>
        <Link href="/admin/courses/new" className="btn-primary">
          + New course
        </Link>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Status</th>
              <th>Lessons</th>
              <th>Enrolled</th>
              <th>Completed</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-sm text-muted">
                  No courses yet. Create your first course.
                </td>
              </tr>
            )}
            {courses.map((c) => (
              <tr key={c.id}>
                <td className="max-w-80">
                  <p className="truncate font-medium text-ink">
                    {c.title} {c.is_featured ? <span className="text-xs text-amber-600">★</span> : null}
                  </p>
                  <p className="truncate text-xs text-muted">/courses/{c.slug}</p>
                </td>
                <td>
                  <span className={`badge ${c.status === "published" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>
                    {c.status}
                  </span>
                </td>
                <td className="text-muted">{Number(c.lessons)}</td>
                <td className="text-muted">{Number(c.enrolled)}</td>
                <td className="text-muted">{Number(c.completed)}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Link href={`/courses/${c.slug}`} target="_blank" className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      View
                    </Link>
                    <Link href={`/admin/courses/${c.id}`} className="rounded-lg px-2.5 py-1 text-xs font-medium text-deep hover:bg-mist">
                      Edit
                    </Link>
                    {user.role !== "author" && (
                      <DeleteButton
                        endpoint={`/api/admin/courses/${c.id}`}
                        label="course"
                        confirmMessage={`Delete "${c.title}"? All lessons, enrollments, progress and submissions for it will be removed.`}
                      />
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
