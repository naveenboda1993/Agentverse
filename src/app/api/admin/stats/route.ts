import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireApiAdmin } from "@/lib/admin";

export async function GET() {
  const auth = await requireApiAdmin();
  if (auth instanceof NextResponse) return auth;

  const [totalPosts, publishedPosts, drafts, leads, newLeads, applications, subscribers] =
    await Promise.all([
      query<{ c: number }>("SELECT COUNT(*) AS c FROM posts"),
      query<{ c: number }>("SELECT COUNT(*) AS c FROM posts WHERE status = 'published'"),
      query<{ c: number }>("SELECT COUNT(*) AS c FROM posts WHERE status = 'draft'"),
      query<{ c: number }>("SELECT COUNT(*) AS c FROM contact_submissions"),
      query<{ c: number }>("SELECT COUNT(*) AS c FROM contact_submissions WHERE status = 'new'"),
      query<{ c: number }>("SELECT COUNT(*) AS c FROM career_applications"),
      query<{ c: number }>("SELECT COUNT(*) AS c FROM newsletter_subscribers WHERE is_active = 1"),
    ]);

  const recentActivity = await query(
    `SELECT a.*, u.name AS user_name
     FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.id DESC LIMIT 10`
  );

  return NextResponse.json({
    stats: {
      totalPosts: totalPosts[0]?.c ?? 0,
      publishedPosts: publishedPosts[0]?.c ?? 0,
      drafts: drafts[0]?.c ?? 0,
      leads: leads[0]?.c ?? 0,
      newLeads: newLeads[0]?.c ?? 0,
      applications: applications[0]?.c ?? 0,
      subscribers: subscribers[0]?.c ?? 0,
    },
    recentActivity,
  });
}
