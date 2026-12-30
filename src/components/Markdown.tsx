import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import DOMPurify from "isomorphic-dompurify";

function isHtml(content: string): boolean {
  const trimmed = content.trim();
  return trimmed.startsWith("<") && /[a-z][\s\S]*>/.test(trimmed);
}

// The page template owns the only <h1>; demote any "# heading" inside CMS content to <h2>.
function demoteH1(html: string): string {
  return html.replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2");
}

const markdownComponents: Components = {
  h1: ({ node, ...props }) => {
    void node;
    return <h2 {...props} />;
  },
};

// Quill saves every space as &nbsp;, which stops text wrapping and overflows on phones.
function normalizeSpaces(html: string): string {
  return html.replace(/&nbsp;/g, " ");
}

function sanitize(html: string): string {
  return demoteH1(DOMPurify.sanitize(normalizeSpaces(html), {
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
  }));
}

export function Markdown({ children }: { children: string }) {
  if (!children) return null;
  if (isHtml(children)) {
    return <div className="prose-av" dangerouslySetInnerHTML={{ __html: sanitize(children) }} />;
  }
  return (
    <div className="prose-av">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {children}
      </ReactMarkdown>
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
