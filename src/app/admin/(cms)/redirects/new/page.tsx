import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { RedirectForm } from "@/components/admin/RedirectForm";

export const dynamic = "force-dynamic";

export default async function NewRedirectPage() {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/redirects" className="text-sm font-medium text-deep hover:underline">
          ← Back to redirects
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Redirect</h1>
      </div>
      <RedirectForm />
    </div>
  );
}
