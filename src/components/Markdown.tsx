import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

function isHtml(content: string): boolean {
  const trimmed = content.trim();
  return trimmed.startsWith("<") && /[a-z][\s\S]*>/.test(trimmed);
}

export function Markdown({ children }: { children: string }) {
  if (!children) return null;
  if (isHtml(children)) {
    return <div className="prose-av" dangerouslySetInnerHTML={{ __html: children }} />;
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
    return <span className="prose-av inline" dangerouslySetInnerHTML={{ __html: children }} />;
  }
  return (
    <span className="prose-av inline">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </span>
  );
}
