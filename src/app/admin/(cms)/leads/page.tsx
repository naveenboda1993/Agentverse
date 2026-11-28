import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { LeadTable } from "@/components/admin/LeadTable";
import type { Lead } from "@/components/admin/LeadTable";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  await requireAdmin();
  const leads = await query<Lead>(
    "SELECT * FROM contact_submissions ORDER BY created_at DESC LIMIT 200"
  );
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Contact Leads</h1>
        <p className="mt-1 text-sm text-muted">
          Enquiries from the website contact form and the mobile app
        </p>
      </div>
      <LeadTable initialLeads={leads} />
    </div>
  );
}
