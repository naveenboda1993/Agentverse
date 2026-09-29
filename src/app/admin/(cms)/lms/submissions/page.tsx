import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { SubmissionReview, type SubmissionRow } from "@/components/admin/lms/SubmissionReview";

export const dynamic = "force-dynamic";

const FILTERS = [
  { key: "submitted", label: "Awaiting review" },
  { key: "needs_revision", label: "Changes requested" },
  { key: "approved", label: "Approved" },
  { key: "all", label: "All" },
];

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const user = await requireAdmin();
  if (user.role === "author") redirect("/admin");
  const { status = "submitted" } = await searchParams;
  const filter = FILTERS.some((f) => f.key === status) ? status : "submitted";

  const rows = await query<SubmissionRow & { submitted_at: Date }>(
    `SELECT s.id, s.status, s.answer_text, s.link_url, s.file_name, s.original_file_name, s.feedback, s.submitted_at,
            st.name AS student_name, st.email AS student_email, l.title AS lesson_title, l.id AS lesson_id,
            c.title AS course_title, c.id AS course_id
     FROM assignment_submissions s
     JOIN students st ON st.id = s.student_id
     JOIN course_lessons l ON l.id = s.lesson_id
     JOIN courses c ON c.id = s.course_id
     ${filter === "all" ? "" : "WHERE s.status = ?"}
     ORDER BY s.submitted_at ${filter === "submitted" ? "ASC" : "DESC"}
     LIMIT 200`,
    filter === "all" ? [] : [filter]
  ).catch(() => []);

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Assignment submissions</h1>
        <p className="mt-1 text-sm text-muted">Approving a submission completes that lesson for the learner (and may issue their certificate).</p>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/admin/lms/submissions?status=${f.key}`}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${filter === f.key ? "bg-deep text-white" : "text-muted hover:bg-white hover:text-ink"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <SubmissionReview
        key={`${filter}-${rows.map((r) => `${r.id}${r.status}`).join(",")}`}
        rows={rows.map((r) => ({ ...r, submitted_at: new Date(r.submitted_at).toISOString() }))}
      />
    </div>
  );
}
