"use client";

import { useSyncExternalStore } from "react";

/**
 * Shown next to file fields only inside the AgentVerse desktop app
 * (user agent contains "AgentVerseDesktop/"). Uploads are done in the
 * browser; the button asks the desktop app to open this page there.
 *
 * How the button works: it opens a file picker, which the desktop app always
 * intercepts and answers with its "Open in browser" dialog. In a normal
 * browser this component renders nothing.
 */

const subscribe = () => () => {};
const isDesktopApp = () => /AgentVerseDesktop\//.test(navigator.userAgent);
const onServer = () => false;

export function DesktopUploadNotice({ className = "" }: { className?: string }) {
  const isDesktop = useSyncExternalStore(subscribe, isDesktopApp, onServer);
  if (!isDesktop) return null;

  const openInBrowser = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.click();
  };

  return (
    <div
      role="note"
      className={`flex flex-wrap items-center gap-3 rounded-lg bg-mist px-3.5 py-2.5 text-sm text-ink ${className}`}
    >
      <span className="flex-1">File uploads open in your web browser.</span>
      <button
        type="button"
        onClick={openInBrowser}
        className="rounded-lg px-2.5 py-1 text-xs font-semibold text-deep hover:bg-white"
      >
        Open in browser
      </button>
    </div>
  );
}
