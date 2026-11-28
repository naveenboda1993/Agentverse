import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  session,
  shell,
  type Session,
  type WebContents,
} from "electron";
import * as path from "node:path";
import {
  APP_ORIGIN,
  deepLinkToUrl,
  isAppUrl,
  isExternalSafe,
  PARTITION,
  PROTOCOL,
  siteUrl,
} from "./config";
import { attachContextMenu, buildAppMenu } from "./menu";
import { startNotifications } from "./notifications";
import { initUpdater } from "./updater";
import { initialBounds, loadWindowState, trackWindowState } from "./windowState";

let mainWindow: BrowserWindow | null = null;
/** A deep link that arrived before the window existed. */
let pendingUrl: string | null = null;

const PRELOAD = path.join(__dirname, "preload.js");
const OFFLINE_PAGE = path.join(__dirname, "..", "renderer", "offline.html");
const ICON = path.join(__dirname, "..", "assets", "icon.png");

// ---------------------------------------------------------------------------
// Single instance and the agentverse:// protocol
// ---------------------------------------------------------------------------

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  registerProtocol();

  // Windows / Linux: a second launch (or a deep link) comes here.
  app.on("second-instance", (_event, argv) => {
    const link = argv.find((arg) => arg.toLowerCase().startsWith(`${PROTOCOL}:`));
    if (link) openDeepLink(link);
    focusWindow();
  });

  // macOS deep links.
  app.on("open-url", (event, url) => {
    event.preventDefault();
    openDeepLink(url);
  });

  app.whenReady().then(start).catch((error: unknown) => {
    dialog.showErrorBox("AgentVerse couldn't start", String(error));
    app.quit();
  });
}

function registerProtocol(): void {
  if (process.defaultApp && process.argv.length >= 2) {
    // Running from source with `electron .`
    app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]);
  } else {
    app.setAsDefaultProtocolClient(PROTOCOL);
  }
}

function openDeepLink(link: string): void {
  const url = deepLinkToUrl(link);
  if (!url) return;
  if (mainWindow && !mainWindow.isDestroyed()) {
    void mainWindow.loadURL(url);
    focusWindow();
  } else {
    pendingUrl = url;
  }
}

function focusWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

// ---------------------------------------------------------------------------
// Start-up
// ---------------------------------------------------------------------------

async function start(): Promise<void> {
  app.setAppUserModelId("in.agentverseai.desktop");

  const ses = session.fromPartition(PARTITION);
  configureSession(ses);

  buildAppMenu({ getWindow: () => mainWindow, openPath: loadPath });

  // Windows / Linux: the first launch may itself be a deep link.
  const firstLink = process.argv.find((arg) => arg.toLowerCase().startsWith(`${PROTOCOL}:`));
  if (firstLink) pendingUrl = deepLinkToUrl(firstLink);

  createMainWindow();
  initUpdater(() => mainWindow);
  startNotifications({ getWindow: () => mainWindow, openUrl: openSiteUrl });

  app.on("activate", () => {
    // macOS: clicking the dock icon with no windows open.
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
    else focusWindow();
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

/** Opens a website URL in the main window (re-creating it on macOS if closed). */
function openSiteUrl(url: string): void {
  if (!isAppUrl(url)) return;
  if (!mainWindow || mainWindow.isDestroyed()) {
    pendingUrl = url;
    createMainWindow();
    return;
  }
  void mainWindow.loadURL(url);
  focusWindow();
}

function loadPath(pathname: string): void {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  void mainWindow.loadURL(siteUrl(pathname));
  focusWindow();
}

// ---------------------------------------------------------------------------
// Session: user agent, permissions, downloads
// ---------------------------------------------------------------------------

function configureSession(ses: Session): void {
  // Lets the website recognise the app (for example to hide upload buttons later).
  ses.setUserAgent(`${ses.getUserAgent()} AgentVerseDesktop/${app.getVersion()}`);

  // Only the website gets permissions, and only harmless ones.
  const allowed = new Set(["clipboard-sanitized-write", "fullscreen"]);
  ses.setPermissionRequestHandler((contents, permission, callback) => {
    callback(allowed.has(permission) && isAppUrl(contents.getURL()));
  });
  ses.setPermissionCheckHandler((_contents, permission, requestingOrigin) => {
    return allowed.has(permission) && requestingOrigin === APP_ORIGIN;
  });

  // Downloads (certificates, course resources) use the normal "Save as" dialog.
  ses.on("will-download", (_event, item) => {
    item.setSaveDialogOptions({
      title: "Save file",
      defaultPath: path.join(app.getPath("downloads"), item.getFilename()),
    });
  });
}

// ---------------------------------------------------------------------------
// Windows
// ---------------------------------------------------------------------------

function webPreferences(): Electron.WebPreferences {
  return {
    partition: PARTITION,
    preload: PRELOAD,
    contextIsolation: true,
    sandbox: true,
    nodeIntegration: false,
    nodeIntegrationInSubFrames: false,
    webviewTag: false,
    spellcheck: true,
    safeDialogs: true,
    navigateOnDragDrop: false,
  };
}

function createMainWindow(): void {
  const state = loadWindowState();

  mainWindow = new BrowserWindow({
    ...initialBounds(state),
    minWidth: 380,
    minHeight: 500,
    show: false,
    title: "AgentVerse",
    icon: process.platform === "darwin" ? undefined : ICON,
    backgroundColor: "#ffffff",
    autoHideMenuBar: false,
    webPreferences: webPreferences(),
  });

  if (state.maximized) mainWindow.maximize();
  trackWindowState(mainWindow, state);

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.webContents.once("did-finish-load", () => {
    if (state.zoom && state.zoom !== 1) mainWindow?.webContents.setZoomFactor(state.zoom);
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Safety net: show the window even if the site is slow to paint.
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) mainWindow.show();
  }, 4000);

  const startUrl = pendingUrl ?? siteUrl("/");
  pendingUrl = null;
  // The persistent session is selected through webPreferences.partition.
  void mainWindow.loadURL(startUrl);
}

/** Rules applied to every page the app opens (main window and pop-ups). */
app.on("web-contents-created", (_event, contents) => {
  secureContents(contents);
});

function secureContents(contents: WebContents): void {
  // <webview> is never needed.
  contents.on("will-attach-webview", (event) => event.preventDefault());

  // Clicked links and redirects: the website stays in the app, everything else
  // (YouTube, LinkedIn, WhatsApp, mail, phone, payment pages…) opens outside.
  const guard = (event: Electron.Event, url: string) => {
    if (isAppUrl(url) || url.startsWith("file:")) {
      if (url.startsWith("file:") && !isOfflinePage(url)) event.preventDefault();
      return;
    }
    event.preventDefault();
    if (isExternalSafe(url)) void shell.openExternal(url);
  };
  contents.on("will-navigate", guard);
  contents.on("will-redirect", (event, url, _isInPlace, isMainFrame) => {
    if (isMainFrame) guard(event, url);
  });

  // target="_blank" and window.open().
  contents.setWindowOpenHandler(({ url }) => {
    if (isAppUrl(url)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          width: 1100,
          height: 800,
          icon: process.platform === "darwin" ? undefined : ICON,
          autoHideMenuBar: true,
          webPreferences: webPreferences(),
        },
      };
    }
    if (isExternalSafe(url)) void shell.openExternal(url);
    return { action: "deny" };
  });

  // No connection / server down → friendly offline page with Retry.
  contents.on("did-fail-load", (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3 /* ERR_ABORTED: navigation replaced */) return;
    if (!isAppUrl(validatedURL)) return;
    void contents.loadFile(OFFLINE_PAGE, {
      query: { url: validatedURL, reason: errorDescription || String(errorCode) },
    });
  });

  attachContextMenu(contents);
}

function isOfflinePage(url: string): boolean {
  try {
    const target = path.normalize(decodeURIComponent(new URL(url).pathname)).toLowerCase();
    return target.endsWith(path.normalize("renderer/offline.html").toLowerCase());
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Uploads happen in the browser only
// ---------------------------------------------------------------------------

let uploadDialogOpen = false;

ipcMain.on("upload-blocked", async (event) => {
  if (uploadDialogOpen) return;
  const win = BrowserWindow.fromWebContents(event.sender);
  const pageUrl = event.sender.getURL();
  const target = isAppUrl(pageUrl) ? pageUrl : siteUrl("/");

  uploadDialogOpen = true;
  try {
    const options: Electron.MessageBoxOptions = {
      type: "info",
      title: "Upload in your browser",
      message: "File uploads are available on the website",
      detail:
        "To keep your files safe, uploads (images, resumes, assignments, course files) " +
        "are done in your web browser. Open this page in your browser to upload; " +
        "you may need to sign in there once.",
      buttons: ["Open in browser", "Cancel"],
      defaultId: 0,
      cancelId: 1,
      noLink: true,
    };
    const { response } = win
      ? await dialog.showMessageBox(win, options)
      : await dialog.showMessageBox(options);
    if (response === 0) await shell.openExternal(target);
  } finally {
    uploadDialogOpen = false;
  }
});
