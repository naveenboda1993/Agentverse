import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Change Password",
  robots: { index: false, follow: false },
};

/**
 * Shown when an account signs in with the public default password. The CMS
 * and admin APIs stay locked until a new password is set.
 */
export default async function ForcedChangePasswordPage() {
  const user = await requireAdmin({ allowPasswordChangePending: true });
  if (!user.mustChangePassword) redirect("/admin");

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist px-5 py-16">
      <div className="w-full max-w-md">
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          You signed in with the default password, which is publicly known. Set a new password
          to continue to the admin panel.
        </div>
        <ChangePasswordForm redirectTo="/admin" />
      </div>
    </main>
  );
}
