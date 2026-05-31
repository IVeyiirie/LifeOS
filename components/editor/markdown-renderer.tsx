import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { Link as LinkIcon, ExternalLink } from "lucide-react";
import Link from "next/link";

function Wikilink({ slug, label }: { slug: string; label: string }) {
  return (
    <Link
      href={`/dashboard/notes/${slug}`}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-medium text-sm hover:bg-primary/20 transition-colors no-underline"
    >
      <LinkIcon className="w-3 h-3" />
      {label}
    </Link>
  );
}

/** Parses [[wikilink]] syntax in text nodes */
function parseWikilinks(text: string): (string | { slug: string; label: string })[] {
  const parts: (string | { slug: string; label: string })[] = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const raw = match[1]!;
    const [label, slug] = raw.split("|").map((s) => s.trim());
    const resolvedSlug = slug || label;
    const resolvedLabel = label || slug;
    parts.push({ slug: resolvedSlug!, label: resolvedLabel! });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function TextWithWikilinks({ text }: { text: string }) {
  const parts = parseWikilinks(text);
  return (
    <>
      {parts.map((part, i) =>
        typeof part === "string" ? (
          <span key={i}>{part}</span>
        ) : (
          <Wikilink key={i} slug={part.slug} label={part.label} />
        ),
      )}
    </>
  );
}

export default function MarkdownRenderer({ content }: { content: string }) {
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-bold prose-headings:tracking-tight prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:bg-muted prose-code:before:content-none prose-code:after:content-none prose-pre:bg-muted prose-pre:border prose-pre:border-border/50">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug]}
        components={{
          a: ({ href, children, ...props }) => {
            if (href?.startsWith("http")) {
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1"
                  {...props}
                >
                  {children}
                  <ExternalLink className="w-3 h-3 inline" />
                </a>
              );
            }
            // Resolve internal links as wikilinks
            const slug = href?.replace(/\.md$/, "").replace(/^\//, "") || "";
            if (slug) {
              return (
                <Link
                  href={`/dashboard/notes/${slug}`}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-medium text-sm hover:bg-primary/20 transition-colors no-underline"
                >
                  <LinkIcon className="w-3 h-3" />
                  {children}
                </Link>
              );
            }
            return <a href={href} {...props}>{children}</a>;
          },
          // Render wikilinks in paragraph text
          p: ({ children, ...props }) => {
            // If there's text content, parse for [[wikilinks]]
            const textContent = extractText(children);
            if (textContent) {
              return <p {...props}><TextWithWikilinks text={textContent} /></p>;
            }
            return <p {...props}>{children}</p>;
          },
          li: ({ children, ...props }) => {
            const textContent = extractText(children);
            if (textContent) {
              return <li {...props}><TextWithWikilinks text={textContent} /></li>;
            }
            return <li {...props}>{children}</li>;
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

/** Naive extraction of text from a ReactNode tree — only handles simple cases */
function extractText(node: React.ReactNode): string | null {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    const texts = node.map(extractText).filter(Boolean);
    return texts.length ? texts.join("") : null;
  }
  return null;
}
