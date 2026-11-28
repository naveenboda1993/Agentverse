/**
 * Runs in every page before the website's own scripts (sandboxed, isolated
 * world; nothing is exposed to the website).
 *
 * Its only job: file uploads are done in the browser, not in the desktop app.
 * Any attempt to pick, drop or paste a file is cancelled and the main process
 * offers to open the page in the user's browser.
 */
import { ipcRenderer, webFrame } from "electron";

const BLOCKED_EVENT = "agentverse:upload-blocked";

let lastNotice = 0;
function notify(): void {
  const now = Date.now();
  if (now - lastNotice < 800) return; // one dialog per action
  lastNotice = now;
  ipcRenderer.send("upload-blocked");
}

function isFileInput(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement && target.type.toLowerCase() === "file"
  );
}

function hasFiles(data: DataTransfer | null): boolean {
  if (!data) return false;
  return Array.from(data.types ?? []).includes("Files") || (data.files?.length ?? 0) > 0;
}

// 1. Clicking a file input, its <label>, or a button that calls input.click():
//    all of them dispatch a click on the input. Cancelling it stops the picker.
window.addEventListener(
  "click",
  (event) => {
    if (!isFileInput(event.target)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    notify();
  },
  true,
);

// Keyboard activation of a focused file input.
window.addEventListener(
  "keydown",
  (event) => {
    if ((event.key === "Enter" || event.key === " ") && isFileInput(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notify();
    }
  },
  true,
);

// 2. Drag and drop of files onto drop zones.
window.addEventListener(
  "dragover",
  (event) => {
    if (!hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
  },
  true,
);
window.addEventListener(
  "drop",
  (event) => {
    if (!hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    notify();
  },
  true,
);

// 3. Pasting images or files into editors.
window.addEventListener(
  "paste",
  (event) => {
    if ((event.clipboardData?.files?.length ?? 0) === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    notify();
  },
  true,
);

// 4. Pickers opened from script without a click event: input.showPicker(),
//    the File System Access API. Patched in the page's own world; they raise
//    an event this preload listens for.
window.addEventListener(BLOCKED_EVENT, () => notify());

const PAGE_PATCH = `(() => {
  const EVENT = ${JSON.stringify(BLOCKED_EVENT)};
  const blocked = () => window.dispatchEvent(new Event(EVENT));
  const proto = HTMLInputElement.prototype;
  const isFile = (el) => String(el.type).toLowerCase() === "file";
  const click = proto.click;
  proto.click = function () { if (isFile(this)) { blocked(); return; } return click.call(this); };
  if (proto.showPicker) {
    const showPicker = proto.showPicker;
    proto.showPicker = function () { if (isFile(this)) { blocked(); return; } return showPicker.call(this); };
  }
  const reject = () => { blocked(); return Promise.reject(new DOMException("Uploads are available in the browser.", "AbortError")); };
  for (const name of ["showOpenFilePicker", "showDirectoryPicker"]) {
    if (name in window) {
      try { Object.defineProperty(window, name, { value: reject, configurable: true }); } catch (e) {}
    }
  }
})();`;

void webFrame.executeJavaScript(PAGE_PATCH).catch(() => undefined);
