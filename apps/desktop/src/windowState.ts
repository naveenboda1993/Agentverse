import { app, screen, type BrowserWindow, type Rectangle } from "electron";
import * as fs from "node:fs";
import * as path from "node:path";

type WindowState = {
  bounds?: Rectangle;
  maximized?: boolean;
  zoom?: number;
};

const DEFAULT_SIZE = { width: 1280, height: 860 };

function stateFile(): string {
  return path.join(app.getPath("userData"), "window-state.json");
}

export function loadWindowState(): WindowState {
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile(), "utf8")) as WindowState;
    if (parsed.bounds && !isVisible(parsed.bounds)) delete parsed.bounds;
    return parsed;
  } catch {
    return {};
  }
}

/** Initial size and position, falling back to a centred default window. */
export function initialBounds(state: WindowState): Partial<Rectangle> {
  if (state.bounds) return state.bounds;
  const { workAreaSize } = screen.getPrimaryDisplay();
  return {
    width: Math.min(DEFAULT_SIZE.width, workAreaSize.width),
    height: Math.min(DEFAULT_SIZE.height, workAreaSize.height),
  };
}

/** The saved window must still overlap a connected display (monitors change). */
function isVisible(bounds: Rectangle): boolean {
  return screen.getAllDisplays().some(({ workArea }) => {
    return (
      bounds.x < workArea.x + workArea.width &&
      bounds.x + bounds.width > workArea.x &&
      bounds.y < workArea.y + workArea.height &&
      bounds.y + bounds.height > workArea.y
    );
  });
}

export function trackWindowState(win: BrowserWindow, state: WindowState): void {
  let timer: NodeJS.Timeout | undefined;

  const save = () => {
    if (win.isDestroyed()) return;
    const next: WindowState = {
      bounds: win.isMaximized() || win.isFullScreen() ? state.bounds : win.getBounds(),
      maximized: win.isMaximized(),
      zoom: win.webContents.getZoomFactor(),
    };
    Object.assign(state, next);
    try {
      fs.mkdirSync(path.dirname(stateFile()), { recursive: true });
      fs.writeFileSync(stateFile(), JSON.stringify(state));
    } catch {
      // Not being able to remember the window size is not worth bothering the user.
    }
  };

  const saveSoon = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, 400);
  };

  win.on("resize", saveSoon);
  win.on("move", saveSoon);
  win.on("maximize", saveSoon);
  win.on("unmaximize", saveSoon);
  win.webContents.on("zoom-changed", saveSoon);
  win.on("close", save);
}
