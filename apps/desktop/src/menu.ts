import {
  app,
  clipboard,
  dialog,
  Menu,
  shell,
  type BrowserWindow,
  type MenuItemConstructorOptions,
  type WebContents,
} from "electron";
import { isAppUrl, NAV_LINKS, siteUrl } from "./config";
import { checkForUpdatesManually } from "./updater";

const isMac = process.platform === "darwin";

type MenuDeps = {
  getWindow: () => BrowserWindow | null;
  openPath: (path: string) => void;
};

function currentContents(deps: MenuDeps): WebContents | null {
  const win = deps.getWindow();
  return win && !win.isDestroyed() ? win.webContents : null;
}

/** The website address of the current page, or the home page when offline. */
function currentSiteUrl(deps: MenuDeps): string {
  const url = currentContents(deps)?.getURL() ?? "";
  return isAppUrl(url) ? url : siteUrl("/");
}

function showAbout(deps: MenuDeps): void {
  const options: Electron.MessageBoxOptions = {
    type: "info",
    title: "About AgentVerse",
    message: `AgentVerse ${app.getVersion()}`,
    detail: [
      "AI automation, courses and learning from AgentVerse Technologies.",
      "",
      `Electron ${process.versions.electron} · Chromium ${process.versions.chrome}`,
      siteUrl("/"),
    ].join("\n"),
  };
  const win = deps.getWindow();
  void (win ? dialog.showMessageBox(win, options) : dialog.showMessageBox(options));
}

export function buildAppMenu(deps: MenuDeps): void {
  const contents = () => currentContents(deps);

  const goMenu: MenuItemConstructorOptions = {
    label: "Go",
    submenu: [
      ...NAV_LINKS.map<MenuItemConstructorOptions>((link) => ({
        label: link.label,
        accelerator: link.accelerator,
        click: () => deps.openPath(link.path),
      })),
      { type: "separator" },
      {
        label: "Back",
        accelerator: isMac ? "Cmd+[" : "Alt+Left",
        click: () => {
          const wc = contents();
          if (wc?.navigationHistory.canGoBack()) wc.navigationHistory.goBack();
        },
      },
      {
        label: "Forward",
        accelerator: isMac ? "Cmd+]" : "Alt+Right",
        click: () => {
          const wc = contents();
          if (wc?.navigationHistory.canGoForward()) wc.navigationHistory.goForward();
        },
      },
    ],
  };

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { label: "About AgentVerse", click: () => showAbout(deps) },
              { label: "Check for updates…", click: () => checkForUpdatesManually() },
              { type: "separator" },
              { role: "services" },
              { type: "separator" },
              { role: "hide" },
              { role: "hideOthers" },
              { role: "unhide" },
              { type: "separator" },
              { role: "quit" },
            ],
          } satisfies MenuItemConstructorOptions,
        ]
      : []),
    {
      label: "File",
      submenu: [
        {
          label: "Open in browser",
          accelerator: "CmdOrCtrl+Shift+O",
          click: () => void shell.openExternal(currentSiteUrl(deps)),
        },
        {
          label: "Copy page link",
          accelerator: "CmdOrCtrl+Shift+C",
          click: () => clipboard.writeText(currentSiteUrl(deps)),
        },
        { type: "separator" },
        {
          label: "Print…",
          accelerator: "CmdOrCtrl+P",
          click: () => contents()?.print(),
        },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { role: "forceReload" },
        ...(app.isPackaged ? [] : [{ role: "toggleDevTools" } as MenuItemConstructorOptions]),
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    goMenu,
    { role: "windowMenu" },
    {
      role: "help",
      submenu: [
        { label: "Contact AgentVerse", click: () => deps.openPath("/contact") },
        { label: "FAQ", click: () => deps.openPath("/faq") },
        { label: "Privacy policy", click: () => deps.openPath("/privacy-policy") },
        { label: "Terms", click: () => deps.openPath("/terms") },
        ...(isMac
          ? []
          : ([
              { type: "separator" },
              { label: "Check for updates…", click: () => checkForUpdatesManually() },
              { label: "About AgentVerse", click: () => showAbout(deps) },
            ] satisfies MenuItemConstructorOptions[])),
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/** Right-click menu: links, spelling, copy / paste, back and reload. */
export function attachContextMenu(contents: WebContents): void {
  contents.on("context-menu", (_event, params) => {
    const items: MenuItemConstructorOptions[] = [];

    if (params.misspelledWord) {
      for (const suggestion of params.dictionarySuggestions.slice(0, 5)) {
        items.push({ label: suggestion, click: () => contents.replaceMisspelling(suggestion) });
      }
      items.push({
        label: "Add to dictionary",
        click: () => contents.session.addWordToSpellCheckerDictionary(params.misspelledWord),
      });
      items.push({ type: "separator" });
    }

    if (params.linkURL) {
      items.push({
        label: "Open link in browser",
        click: () => void shell.openExternal(params.linkURL),
      });
      items.push({ label: "Copy link", click: () => clipboard.writeText(params.linkURL) });
      items.push({ type: "separator" });
    }

    if (params.isEditable) {
      items.push(
        { role: "undo", enabled: params.editFlags.canUndo },
        { role: "redo", enabled: params.editFlags.canRedo },
        { type: "separator" },
        { role: "cut", enabled: params.editFlags.canCut },
        { role: "copy", enabled: params.editFlags.canCopy },
        { role: "paste", enabled: params.editFlags.canPaste },
        { role: "selectAll" },
      );
    } else if (params.selectionText) {
      items.push({ role: "copy" });
    } else {
      items.push(
        {
          label: "Back",
          enabled: contents.navigationHistory.canGoBack(),
          click: () => contents.navigationHistory.goBack(),
        },
        {
          label: "Forward",
          enabled: contents.navigationHistory.canGoForward(),
          click: () => contents.navigationHistory.goForward(),
        },
        { label: "Reload", click: () => contents.reload() },
      );
    }

    if (!app.isPackaged) {
      items.push(
        { type: "separator" },
        { label: "Inspect element", click: () => contents.inspectElement(params.x, params.y) },
      );
    }

    Menu.buildFromTemplate(items).popup();
  });
}
