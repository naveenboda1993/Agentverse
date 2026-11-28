import { app, dialog, type BrowserWindow } from "electron";
import { autoUpdater } from "electron-updater";

/**
 * Auto-updates from the "publish" URL in package.json
 * (https://agentverseai.in/downloads/desktop by default).
 *
 * Only runs in packaged builds. Windows (NSIS), macOS (zip, signed builds only)
 * and Linux AppImage update themselves; .deb / .rpm users update with their
 * package manager or a new download.
 */

let manualCheck = false;
let started = false;
let getWindow: () => BrowserWindow | null = () => null;

function parent(): BrowserWindow | undefined {
  const win = getWindow();
  return win && !win.isDestroyed() ? win : undefined;
}

async function show(options: Electron.MessageBoxOptions): Promise<number> {
  const win = parent();
  const result = win ? await dialog.showMessageBox(win, options) : await dialog.showMessageBox(options);
  return result.response;
}

export function initUpdater(windowGetter: () => BrowserWindow | null): void {
  getWindow = windowGetter;
  if (!app.isPackaged || started) return;
  started = true;

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on("update-not-available", () => {
    if (!manualCheck) return;
    manualCheck = false;
    void show({
      type: "info",
      title: "AgentVerse",
      message: "You're up to date",
      detail: `AgentVerse ${app.getVersion()} is the latest version.`,
    });
  });

  autoUpdater.on("update-available", (info) => {
    if (!manualCheck) return;
    manualCheck = false;
    void show({
      type: "info",
      title: "AgentVerse",
      message: `Downloading AgentVerse ${info.version}`,
      detail: "We'll let you know when it's ready to install.",
    });
  });

  autoUpdater.on("update-downloaded", async (info) => {
    const response = await show({
      type: "info",
      title: "Update ready",
      message: `AgentVerse ${info.version} is ready to install`,
      detail: "Restart now to update, or it will be installed the next time you quit.",
      buttons: ["Restart now", "Later"],
      defaultId: 0,
      cancelId: 1,
    });
    if (response === 0) autoUpdater.quitAndInstall();
  });

  autoUpdater.on("error", (error) => {
    if (!manualCheck) return; // background checks fail quietly (offline, no release yet)
    manualCheck = false;
    void show({
      type: "warning",
      title: "AgentVerse",
      message: "Couldn't check for updates",
      detail: error?.message ?? String(error),
    });
  });

  void autoUpdater.checkForUpdates().catch(() => undefined);
  // Check again every 6 hours for people who leave the app open.
  setInterval(() => void autoUpdater.checkForUpdates().catch(() => undefined), 6 * 60 * 60 * 1000);
}

/** "Help → Check for updates…" */
export function checkForUpdatesManually(): void {
  if (!app.isPackaged) {
    void show({
      type: "info",
      title: "AgentVerse",
      message: "Updates are only available in installed builds.",
    });
    return;
  }
  manualCheck = true;
  void autoUpdater.checkForUpdates().catch(() => undefined);
}
