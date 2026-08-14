import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { SectionForm } from "@/components/admin/SectionForm";

export const dynamic = "force-dynamic";

export default async function NewServicePage() {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/services" className="text-sm font-medium text-deep hover:underline">
          ← Back to services
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Service</h1>
      </div>
      <SectionForm type="service" />
    </div>
  );
}
