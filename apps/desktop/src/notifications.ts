import { app, dialog, net, Notification, shell, type BrowserWindow } from "electron";
import * as fs from "node:fs";
import * as path from "node:path";
import { isAppUrl, siteUrl } from "./config";

/**
 * Native desktop notifications and the "update required" check.
 *
 * - Polls GET /api/v1/notifications (sent from Admin → Apps) every 15 minutes
 *   and shows new ones as system notifications. Clicking opens the page.
 * - Reads GET /api/v1/config: below desktop.minVersion the user is asked to
 *   update (auto-update normally gets there first).
 */

const POLL_MS = 15 * 60 * 1000;
const FIRST_POLL_MS = 20 * 1000;

type FeedItem = { id: number; title: string; body: string; path: string | null; url: string };
type Release = { minVersion: string; latestVersion: string; updateUrl: string };

type Deps = {
  getWindow: () => BrowserWindow | null;
  openUrl: (url: string) => void;
};

function stateFile(): string {
  return path.join(app.getPath("userData"), "notifications.json");
}

function readLastId(): number | null {
  try {
    const { lastId } = JSON.parse(fs.readFileSync(stateFile(), "utf8")) as { lastId?: number };
    return typeof lastId === "number" ? lastId : null;
  } catch {
    return null;
  }
}

function writeLastId(lastId: number): void {
  try {
    fs.mkdirSync(path.dirname(stateFile()), { recursive: true });
    fs.writeFileSync(stateFile(), JSON.stringify({ lastId }));
  } catch {
    // Worst case a notification is shown twice.
  }
}

async function getJson<T>(pathname: string): Promise<T | null> {
  try {
    const res = await net.fetch(siteUrl(pathname), {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null; // offline
  }
}

export function compareVersions(a: string, b: string): number {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

async function poll(deps: Deps): Promise<void> {
  const lastId = readLastId();
  const feed = await getJson<{ notifications: FeedItem[] }>(
    `/api/v1/notifications?audience=desktop&after=${lastId ?? 0}`
  );
  if (!feed) return;
  const items = feed.notifications ?? [];
  if (items.length === 0) {
    if (lastId === null) writeLastId(0);
    return;
  }

  const newest = Math.max(...items.map((n) => n.id));
  // First run: don't replay old announcements, just remember where we are.
  if (lastId === null) {
    writeLastId(newest);
    return;
  }
  writeLastId(newest);

  if (!Notification.isSupported()) return;
  // Oldest first, at most 3 at a time.
  for (const item of [...items].sort((a, b) => a.id - b.id).slice(-3)) {
    const target = item.url && isAppUrl(item.url) ? item.url : siteUrl(item.path || "/");
    const notification = new Notification({ title: item.title, body: item.body, silent: false });
    notification.on("click", () => deps.openUrl(target));
    notification.show();
  }
}

let versionPrompted = false;

async function checkMinimumVersion(deps: Deps): Promise<void> {
  if (versionPrompted) return;
  const config = await getJson<{ desktop?: Release }>("/api/v1/config");
  const release = config?.desktop;
  if (!release || compareVersions(app.getVersion(), release.minVersion) >= 0) return;
  versionPrompted = true;

  const options: Electron.MessageBoxOptions = {
    type: "warning",
    title: "Update required",
    message: "Please update AgentVerse",
    detail:
      `This version (${app.getVersion()}) is no longer supported. ` +
      `Download version ${release.minVersion} or later.`,
    buttons: ["Download update", "Later"],
    defaultId: 0,
    cancelId: 1,
  };
  const win = deps.getWindow();
  const { response } = win
    ? await dialog.showMessageBox(win, options)
    : await dialog.showMessageBox(options);
  if (response === 0 && /^https:\/\//i.test(release.updateUrl)) {
    await shell.openExternal(release.updateUrl);
  }
}

export function startNotifications(deps: Deps): void {
  const run = () => {
    void poll(deps);
    void checkMinimumVersion(deps);
  };
  setTimeout(run, FIRST_POLL_MS);
  setInterval(run, POLL_MS);
}
