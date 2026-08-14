import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { ContentCalendarForm } from "@/components/admin/ContentCalendarForm";

export const dynamic = "force-dynamic";

export default async function NewContentCalendarPage() {
  await requireAdmin();
  const users = await query<{ id: number; name: string }>("SELECT id, name FROM users ORDER BY name");

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/content-calendar" className="text-sm font-medium text-deep hover:underline">
          ← Back to content calendar
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Entry</h1>
      </div>
      <ContentCalendarForm users={users} />
    </div>
  );
}
