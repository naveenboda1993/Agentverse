import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin();

  const [counts, recent, recentLeads] = await Promise.all([
    query<{ content_total: number }>(`
      SELECT (SELECT COUNT(*) FROM posts) + (SELECT COUNT(*) FROM faqs) + (SELECT COUNT(*) FROM career_jobs) AS content_total
    `),
    query<{ c: number }>(`SELECT COUNT(*) AS c FROM posts`),
    query<{ c: number }>(`SELECT COUNT(*) AS c FROM posts WHERE status = 'published'`),
  ]);

  const [leadCount, leadNew, appCount, subCount] = await Promise.all([
    query<{ c: number }>("SELECT COUNT(*) AS c FROM contact_submissions"),
    query<{ c: number }>("SELECT COUNT(*) AS c FROM contact_submissions WHERE status = 'new'"),
    query<{ c: number }>("SELECT COUNT(*) AS c FROM career_applications"),
    query<{ c: number }>("SELECT COUNT(*) AS c FROM newsletter_subscribers WHERE is_active = 1"),
  ]);

  const leads = await query<{
    id: number;
    name: string;
    email: string;
    company: string | null;
    service: string | null;
    created_at: Date | string;
    status: string;
  }>(
    "SELECT id, name, email, company, service, created_at, status FROM contact_submissions ORDER BY id DESC LIMIT 6"
  );

  const posts = await query<{
    id: number;
    title: string;
    status: string;
    updated_at: Date | string;
  }>("SELECT id, title, status, updated_at FROM posts ORDER BY id DESC LIMIT 6");

  const stats = [
    { label: "Total Posts", value: recent[0]?.c ?? 0, href: "/admin/blog" },
    { label: "Published", value: recentLeads[0]?.c ?? 0, href: "/admin/blog" },
    { label: "New Leads", value: leadNew[0]?.c ?? 0, href: "/admin/leads" },
    { label: "Total Leads", value: leadCount[0]?.c ?? 0, href: "/admin/leads" },
    { label: "Applications", value: appCount[0]?.c ?? 0, href: "/admin/applications" },
    { label: "Subscribers", value: subCount[0]?.c ?? 0, href: "/admin/settings" },
  ];

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            {counts[0]?.content_total ?? 0} items of content managed across the site
          </p>
        </div>
        <Link href="/admin/blog/new" className="btn-primary">
          + New post
        </Link>
      </div>

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="card p-4 transition-shadow hover:shadow-md">
            <p className="text-2xl font-bold text-deep">{s.value}</p>
            <p className="mt-1 text-xs font-medium text-muted">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Latest leads</h2>
            <Link href="/admin/leads" className="text-xs font-semibold text-deep hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-line">
            {leads.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">No leads yet</p>
            )}
            {leads.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{l.name}</p>
                  <p className="truncate text-xs text-muted">
                    {l.email}
                    {l.company ? ` · ${l.company}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[11px] text-muted">{formatDate(l.created_at)}</p>
                  <p
                    className={`badge mt-1 ${
                      l.status === "new"
                        ? "bg-blue-50 text-blue-700"
                        : l.status === "converted"
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {l.status}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Recent posts</h2>
            <Link href="/admin/blog" className="text-xs font-semibold text-deep hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-line">
            {posts.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">No posts yet</p>
            )}
            {posts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <p className="min-w-0 truncate text-sm font-medium text-ink">{p.title}</p>
                <p
                  className={`badge shrink-0 ${
                    p.status === "published"
                      ? "bg-green-50 text-green-700"
                      : p.status === "draft"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {p.status}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
