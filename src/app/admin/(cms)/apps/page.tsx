import { requireEditor } from "@/lib/auth";
import { query } from "@/lib/db";
import { deviceCounts, getConfigValues } from "@/lib/api/apps";
import { AppsManager, type SentNotification } from "@/components/admin/AppsManager";

export const dynamic = "force-dynamic";

async function loadHistory(): Promise<{ rows: SentNotification[]; ready: boolean }> {
  try {
    const rows = await query<SentNotification>(
      `SELECT id, title, body, link_path, audience, status, sent_count, failed_count,
              error_message, created_at, sent_at
         FROM app_notifications ORDER BY id DESC LIMIT 50`
    );
    return { rows, ready: true };
  } catch (err) {
    if ((err as { code?: string }).code === "ER_NO_SUCH_TABLE") return { rows: [], ready: false };
    throw err;
  }
}

export default async function AdminAppsPage() {
  const user = await requireEditor();
  const [history, devices, config] = await Promise.all([
    loadHistory(),
    deviceCounts(),
    getConfigValues(),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-ink">Mobile &amp; Desktop Apps</h1>
        <p className="mt-1 text-sm text-muted">
          Send notifications to the apps and control which app versions are supported
        </p>
      </div>
      {!history.ready ? (
        <p className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          Run <code>database/mobile_push_releases.sql</code> from Database Setup to enable app
          notifications and release settings.
        </p>
      ) : null}
      <AppsManager
        initialHistory={history.rows}
        devices={devices}
        initialConfig={config}
        canEditConfig={user.role === "admin"}
      />
    </div>
  );
}
