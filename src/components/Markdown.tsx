import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import DOMPurify from "isomorphic-dompurify";

function isHtml(content: string): boolean {
  const trimmed = content.trim();
  return trimmed.startsWith("<") && /[a-z][\s\S]*>/.test(trimmed);
}

function sanitize(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr",
      "strong", "em", "u", "s", "a", "img",
      "ul", "ol", "li", "blockquote", "pre", "code",
      "table", "thead", "tbody", "tr", "th", "td",
      "div", "span", "figure", "figcaption",
    ],
    ALLOWED_ATTR: [
      "href", "target", "rel", "src", "alt", "width", "height",
      "class", "id", "title", "colspan", "rowspan",
    ],
    ALLOW_DATA_ATTR: false,
  });
}

export function Markdown({ children }: { children: string }) {
  if (!children) return null;
  if (isHtml(children)) {
    return <div className="prose-av" dangerouslySetInnerHTML={{ __html: sanitize(children) }} />;
  }
  return (
    <div className="prose-av">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

export function MarkdownInline({ children }: { children: string }) {
  if (!children) return null;
  if (isHtml(children)) {
    return <span className="prose-av inline" dangerouslySetInnerHTML={{ __html: sanitize(children) }} />;
  }
  return (
    <span className="prose-av inline">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </span>
  );
}
