import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdmin();
  const settings = await query<{ setting_key: string; setting_value: string }>(
    "SELECT setting_key, setting_value FROM settings"
  );
  const map: Record<string, string> = {};
  for (const s of settings) map[s.setting_key] = s.setting_value;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Site Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Global values used across the site. Analytics fields fall back to the matching{" "}
          <code className="rounded bg-mist px-1 text-xs">NEXT_PUBLIC_*</code> environment
          variables when left empty.
        </p>
      </div>
      <SettingsForm initial={map} />
      <div className="mt-10">
        <ChangePasswordForm />
      </div>
    </div>
  );
}
