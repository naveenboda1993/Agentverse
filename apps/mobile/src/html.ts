import { marked } from "marked";
import type { ContentFormat } from "@agentverse/shared";
import { colors } from "./theme";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Builds a full HTML page for a blog post or service description, rendered in
 * a WebView with JavaScript disabled. Content comes from the AgentVerse CMS.
 */
export function articleHtml(opts: {
  title: string;
  meta?: string;
  imageUrl?: string | null;
  content: string;
  format: ContentFormat;
}): string {
  const body =
    opts.format === "markdown"
      ? (marked.parse(opts.content, { async: false, gfm: true }) as string)
      : opts.content;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 20px 18px 48px;
    font: 17px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: ${colors.ink}; background: #fff; word-wrap: break-word;
  }
  .wrap { max-width: 760px; margin: 0 auto; }
  .meta { color: ${colors.muted}; font-size: 14px; margin: 0 0 6px; }
  h1.title { font-size: 26px; line-height: 1.25; margin: 0 0 16px; }
  .hero { width: 100%; height: auto; border-radius: 14px; margin: 4px 0 20px; }
  h1, h2, h3, h4 { line-height: 1.3; color: ${colors.ink}; }
  h1 { font-size: 24px; } h2 { font-size: 21px; margin-top: 28px; } h3 { font-size: 18px; margin-top: 22px; }
  p, li { color: #23324d; }
  a { color: ${colors.deep}; }
  img, video, iframe { max-width: 100%; height: auto; border-radius: 10px; }
  pre { background: ${colors.mist}; padding: 14px; border-radius: 10px; overflow-x: auto; font-size: 14px; }
  code { font-family: Menlo, Consolas, monospace; font-size: 0.9em; }
  :not(pre) > code { background: ${colors.mist}; padding: 2px 5px; border-radius: 4px; }
  blockquote { margin: 16px 0; padding: 4px 16px; border-left: 4px solid ${colors.azure}; color: ${colors.muted}; }
  table { width: 100%; border-collapse: collapse; display: block; overflow-x: auto; font-size: 15px; }
  th, td { border: 1px solid ${colors.line}; padding: 8px 10px; text-align: left; }
  th { background: ${colors.mist}; }
  hr { border: 0; border-top: 1px solid ${colors.line}; margin: 28px 0; }
</style>
</head>
<body>
<div class="wrap">
  ${opts.meta ? `<p class="meta">${escapeHtml(opts.meta)}</p>` : ""}
  <h1 class="title">${escapeHtml(opts.title)}</h1>
  ${opts.imageUrl ? `<img class="hero" src="${escapeHtml(opts.imageUrl)}" alt="" />` : ""}
  ${body}
</div>
</body>
</html>`;
}
