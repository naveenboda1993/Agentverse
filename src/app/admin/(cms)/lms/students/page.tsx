import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { StudentActions } from "@/components/admin/lms/StudentActions";

export const dynamic = "force-dynamic";

type Row = {
  id: number;
  name: string;
  email: string;
  is_active: number;
  created_at: Date;
  last_login_at: Date | null;
  enrolled: number;
  completed: number;
};

export default async function StudentsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireAdmin();
  if (user.role === "author") redirect("/admin");
  const { q = "" } = await searchParams;
  const term = q.trim().slice(0, 100);

  const students = await query<Row>(
    `SELECT s.id, s.name, s.email, s.is_active, s.created_at, s.last_login_at,
            (SELECT COUNT(*) FROM course_enrollments e WHERE e.student_id = s.id) AS enrolled,
            (SELECT COUNT(*) FROM course_enrollments e WHERE e.student_id = s.id AND e.completed_at IS NOT NULL) AS completed
     FROM students s
     ${term ? "WHERE s.name LIKE ? OR s.email LIKE ?" : ""}
     ORDER BY s.created_at DESC LIMIT 500`,
    term ? [`%${term}%`, `%${term}%`] : []
  ).catch(() => []);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Students</h1>
          <p className="mt-1 text-sm text-muted">{students.length} learner accounts{term ? ` matching “${term}”` : ""}</p>
        </div>
        <form className="flex gap-2" action="/admin/lms/students">
          <input name="q" defaultValue={term} className="input" placeholder="Search name or email" />
          <button className="btn-outline">Search</button>
        </form>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Learner</th>
              <th>Joined</th>
              <th>Last sign-in</th>
              <th>Enrolled</th>
              <th>Completed</th>
              <th>Status</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-muted">No students yet.</td>
              </tr>
            )}
            {students.map((s) => (
              <tr key={s.id}>
                <td className="max-w-72">
                  <p className="truncate font-medium text-ink">{s.name}</p>
                  <p className="truncate text-xs text-muted">{s.email}</p>
                </td>
                <td className="text-muted">{formatDate(s.created_at)}</td>
                <td className="text-muted">{s.last_login_at ? formatDate(s.last_login_at) : "—"}</td>
                <td className="text-muted">{Number(s.enrolled)}</td>
                <td className="text-muted">{Number(s.completed)}</td>
                <td>
                  <span className={`badge ${s.is_active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                    {s.is_active ? "active" : "disabled"}
                  </span>
                </td>
                <td>
                  <StudentActions id={s.id} active={!!s.is_active} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
