import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { SectionForm } from "@/components/admin/SectionForm";

export const dynamic = "force-dynamic";

export default async function NewIndustryPage() {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/industries" className="text-sm font-medium text-deep hover:underline">
          ← Back to industries
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Industry</h1>
      </div>
      <SectionForm type="industry" />
    </div>
  );
}
