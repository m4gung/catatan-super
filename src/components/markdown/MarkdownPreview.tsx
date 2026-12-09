import { useMemo, useState } from 'react';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import { FileText, X } from 'lucide-react';
import {
  preprocessWikiLinks,
  toggleMarkdownCheckbox,
  toggleMarkdownCheckboxAtLine,
} from '@/services/markdownService';
import { DiagramEmbed } from '@/components/diagrams/DiagramEmbed';
import { PdfViewer } from '@/components/pdf/PdfViewer';
import { CalcBlock } from './CalcBlock';
import { CodeBlockPro } from './CodeBlockPro';
import { MarkdownImage } from './MarkdownImage';

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  protocols: {
    ...defaultSchema.protocols,
    href: [...(defaultSchema.protocols?.href ?? []), 'wikilink', 'pdf-attachment'],
    src: [...(defaultSchema.protocols?.src ?? []), 'attachment'],
  },
  attributes: {
    ...defaultSchema.attributes,
    '*': [...(defaultSchema.attributes?.['*'] ?? []), 'className', 'style'],
    input: ['type', 'checked', 'disabled', 'data*', 'dataCheckboxLine', 'data-checkbox-line'],
    img: ['src', 'alt', 'title', 'width', 'height'],
  },
};

interface HastNode {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  position?: { start?: { line?: number } };
  children?: HastNode[];
}

function rehypePreserveCheckboxLine() {
  const walk = (node: HastNode, inheritedLine?: number) => {
    const currentLine = node.position?.start?.line ?? inheritedLine;
    if (
      node.type === 'element' &&
      node.tagName === 'input' &&
      node.properties?.type === 'checkbox' &&
      currentLine
    ) {
      node.properties.dataCheckboxLine = String(currentLine);
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children) walk(child, currentLine);
    }
  };
  return (tree: HastNode) => walk(tree);
}

interface MarkdownPreviewProps {
  content: string;
  autoSortChecklist?: boolean;
  onChangeContent?: (nextContent: string) => void;
  onWikiLinkClick?: (title: string) => void;
}

export function MarkdownPreview({
  content,
  autoSortChecklist = false,
  onChangeContent,
  onWikiLinkClick,
}: MarkdownPreviewProps) {
  const processed = useMemo(() => preprocessWikiLinks(content), [content]);
  const [openPdfId, setOpenPdfId] = useState<string | null>(null);

  // Track checkbox index sequentially during each render pass
  let checkboxCounter = 0;

  return (
    <div className="markdown-preview space-y-3 text-sm leading-7 text-stone-800 dark:text-stone-200">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypePreserveCheckboxLine, [rehypeSanitize, SANITIZE_SCHEMA], rehypeKatex]}
        urlTransform={(url) =>
          url.startsWith('wikilink://') ||
          url.startsWith('attachment://') ||
          url.startsWith('pdf-attachment://')
            ? url
            : defaultUrlTransform(url)
        }
        components={{
          h1: ({ children }) => (
            <h1 className="mt-6 mb-3 border-b border-stone-200 pb-2 text-2xl font-bold text-stone-900 dark:border-stone-800 dark:text-stone-100">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-5 mb-2 text-xl font-semibold text-stone-900 dark:text-stone-100">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-4 mb-1.5 text-lg font-semibold text-stone-900 dark:text-stone-100">
              {children}
            </h3>
          ),
          p: ({ children }) => <p className="my-2 leading-7">{children}</p>,
          ul: ({ children, className }) => (
            <ul
              className={
                className?.includes('contains-task-list')
                  ? 'my-2 space-y-1.5 pl-1 list-none'
                  : 'my-2 list-disc space-y-1 pl-6'
              }
            >
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 pl-6">{children}</ol>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-4 border-amber-400 bg-amber-50/50 py-1.5 pl-4 text-stone-700 italic dark:bg-amber-500/10 dark:text-stone-300">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-xl border border-stone-200 dark:border-stone-800">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-stone-100 text-xs font-semibold uppercase text-stone-600 dark:bg-stone-900 dark:text-stone-400">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border-b border-stone-200 px-3.5 py-2.5 dark:border-stone-800">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-stone-100 px-3.5 py-2 dark:border-stone-800/60">
              {children}
            </td>
          ),
          a: ({ href, children }) => {
            if (href?.startsWith('pdf-attachment://')) {
              const attId = href.replace('pdf-attachment://', '').trim();
              return (
                <button
                  type="button"
                  onClick={() => setOpenPdfId(attId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {children}
                </button>
              );
            }
            if (href?.startsWith('wikilink://')) {
              const targetTitle = decodeURIComponent(href.replace('wikilink://', ''));
              return (
                <button
                  type="button"
                  onClick={() => onWikiLinkClick?.(targetTitle)}
                  className="inline font-medium text-amber-600 underline decoration-amber-400/60 underline-offset-2 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300"
                >
                  [[{children}]]
                </button>
              );
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-amber-600 underline underline-offset-2 hover:text-amber-700 dark:text-amber-400"
              >
                {children}
              </a>
            );
          },
          input: ({ node, type, checked, ...rest }) => {
            if (type !== 'checkbox') return <input type={type} />;
            const idx = checkboxCounter++;
            const rawLine =
              (rest as Record<string, unknown>)['data-checkbox-line'] ??
              node?.properties?.dataCheckboxLine ??
              node?.position?.start?.line;
            const sourceLine = rawLine ? Number(rawLine) : undefined;
            return (
              <input
                type="checkbox"
                data-checkbox-line={sourceLine}
                checked={Boolean(checked)}
                onChange={() => {
                  if (!onChangeContent) return;
                  const next =
                    typeof sourceLine === 'number' && !Number.isNaN(sourceLine)
                      ? toggleMarkdownCheckboxAtLine(
                          content,
                          sourceLine - 1,
                          autoSortChecklist
                        )
                      : toggleMarkdownCheckbox(content, idx, autoSortChecklist);
                  onChangeContent(next);
                }}
                className="mr-2 h-4 w-4 cursor-pointer rounded border-stone-300 accent-amber-500"
              />
            );
          },
          img: ({ src, alt, title }) => (
            <MarkdownImage
              src={src}
              alt={alt}
              title={title}
              onUpdateImageMeta={
                onChangeContent
                  ? (targetSrc, nextTitle, nextAlt) => {
                      const escaped = targetSrc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                      const regex = new RegExp(
                        `!\\[[^\\]]*\\]\\(${escaped}(?:\\s+"[^"]*")?\\)`
                      );
                      const titlePart = nextTitle ? ` "${nextTitle}"` : '';
                      const updated = content.replace(
                        regex,
                        `![${nextAlt}](${targetSrc}${titlePart})`
                      );
                      onChangeContent(updated);
                    }
                  : undefined
              }
            />
          ),
          code: ({ className, children }) => {
            const match = /language-([\w-]+)/.exec(className || '');
            const lang = match?.[1]?.toLowerCase() ?? '';
            const text = String(children).replace(/\n$/, '');
            const isBlock = Boolean(match) || text.includes('\n');
            if (!isBlock) {
              return (
                <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[13px] text-amber-700 dark:bg-stone-800 dark:text-amber-300">
                  {children}
                </code>
              );
            }
            if (lang === 'calc' || lang === 'calculation') {
              return <CalcBlock source={text} />;
            }
            if (lang === 'mermaid') {
              return <DiagramEmbed type="mermaid" source={text} />;
            }
            if (lang === 'plantuml' || lang === 'puml') {
              return <DiagramEmbed type="plantuml" source={text} />;
            }
            return <CodeBlockPro code={text} language={lang || 'text'} />;
          },
        }}
      >
        {processed}
      </ReactMarkdown>

      {openPdfId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900">
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-2.5 dark:border-stone-800">
              <span className="text-xs font-semibold">Original PDF Viewer</span>
              <button
                type="button"
                aria-label="Close PDF viewer"
                onClick={() => setOpenPdfId(null)}
                className="rounded p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden p-3">
              <PdfViewer attachmentId={openPdfId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
