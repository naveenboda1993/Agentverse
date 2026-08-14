import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { FaqManager } from "@/components/admin/FaqManager";
import type { Faq } from "@/components/admin/FaqManager";

export const dynamic = "force-dynamic";

export default async function AdminFaqsPage() {
  await requireAdmin();
  const faqs = await query<Faq>("SELECT * FROM faqs ORDER BY order_index ASC, id ASC");
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">FAQs</h1>
        <p className="mt-1 text-sm text-muted">Manage questions shown on the FAQ page</p>
      </div>
      <FaqManager initialFaqs={faqs} />
    </div>
  );
}
