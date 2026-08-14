import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { LearnForm } from "@/components/admin/LearnForm";

export const dynamic = "force-dynamic";

export default async function NewLearnPage() {
  await requireAdmin();
  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/learn" className="text-sm font-medium text-deep hover:underline">
          ← Back to Learning Hub
        </Link>
        <h1 className="mt-1 text-2xl font-semibold text-ink">New Article</h1>
      </div>
      <LearnForm />
    </div>
  );
}
