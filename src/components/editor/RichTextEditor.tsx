import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import TurndownService from 'turndown';
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { evaluateInlineCalculationLine } from '@/services/calculationEngine';
import { SlashCommandMenu, type SlashCommandItem } from './SlashCommandMenu';

export type RichToolbarAction =
  | 'undo'
  | 'redo'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'highlight'
  | 'inlineCode'
  | 'clearFormat'
  | 'bulletList'
  | 'orderedList'
  | 'checklist'
  | 'blockquote'
  | 'codeBlock'
  | 'calcBlock'
  | 'table'
  | 'divider'
  | 'link';

export interface RichTextEditorHandle {
  execAction: (action: RichToolbarAction) => void;
  insertSnippet: (markdown: string) => void;
}

interface RichTextEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  readOnly?: boolean;
  fontSize?: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

/**
 * Converts Markdown source into clean HTML for the WYSIWYG Rich Text canvas.
 */
export function markdownToRichHtml(md: string): string {
  if (!md.trim()) return '<p><br></p>';
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuf: string[] = [];

  const flushCode = () => {
    out.push(
      `<pre data-lang="${escapeHtml(codeLang)}"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`
    );
    codeBuf = [];
    codeLang = '';
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        flushCode();
        inCode = false;
      } else {
        inCode = true;
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    if (/^###\s+/.test(line)) {
      out.push(`<h3>${formatInlineMarkdown(line.replace(/^###\s+/, ''))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      out.push(`<h2>${formatInlineMarkdown(line.replace(/^##\s+/, ''))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      out.push(`<h1>${formatInlineMarkdown(line.replace(/^#\s+/, ''))}</h1>`);
    } else if (/^>\s*/.test(line)) {
      out.push(`<blockquote>${formatInlineMarkdown(line.replace(/^>\s*/, ''))}</blockquote>`);
    } else if (/^---+$/.test(line.trim())) {
      out.push('<hr>');
    } else if (/^\s*[-*]\s+\[[ xX]\]\s*/.test(line)) {
      const checked = /\[[xX]\]/.test(line);
      const body = line.replace(/^\s*[-*]\s+\[[ xX]\]\s*/, '');
      out.push(
        `<p data-task="${checked ? 'done' : 'todo'}">${checked ? '☑' : '☐'} ${formatInlineMarkdown(body)}</p>`
      );
    } else if (/^\s*[-*]\s+/.test(line)) {
      out.push(`<ul><li>${formatInlineMarkdown(line.replace(/^\s*[-*]\s+/, ''))}</li></ul>`);
    } else if (/^\s*\d+\.\s+/.test(line)) {
      out.push(`<ol><li>${formatInlineMarkdown(line.replace(/^\s*\d+\.\s+/, ''))}</li></ol>`);
    } else if (!line.trim()) {
      out.push('<p><br></p>');
    } else {
      out.push(`<p>${formatInlineMarkdown(line)}</p>`);
    }
  }
  if (inCode) flushCode();

  return out
    .join('')
    .replace(/<\/ul><ul>/g, '')
    .replace(/<\/ol><ol>/g, '');
}

export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(
  function RichTextEditor({ value, onChange, readOnly = false, fontSize = 15 }, ref) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastMarkdownRef = useRef<string>(value);
  const [floatingPos, setFloatingPos] = useState<{ top: number; left: number } | null>(null);
  const [slashState, setSlashState] = useState<{
    query: string;
    position: { top: number; left: number };
  } | null>(null);

  const turndown = useMemo(() => {
    const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
    td.addRule('taskParagraph', {
      filter: (node) => node.nodeName === 'P' && (node as HTMLElement).hasAttribute('data-task'),
      replacement: (content, node) => {
        const done = (node as HTMLElement).getAttribute('data-task') === 'done';
        const clean = content.replace(/^[☑☐]\s*/, '');
        return `- [${done ? 'x' : ' '}] ${clean}\n`;
      },
    });
    return td;
  }, []);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    // Avoid resetting the caret when external value equals what the editor just emitted
    if (value !== lastMarkdownRef.current) {
      el.innerHTML = markdownToRichHtml(value);
      lastMarkdownRef.current = value;
    } else if (!el.innerHTML) {
      el.innerHTML = markdownToRichHtml(value);
    }
  }, [value]);

  const syncFromDom = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const md = turndown.turndown(el.innerHTML).replace(/\n{3,}/g, '\n\n');
    lastMarkdownRef.current = md;
    onChange(md);
  }, [onChange, turndown]);

  const updateFloatingToolbar = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !editorRef.current?.contains(sel.anchorNode)) {
      setFloatingPos(null);
      return;
    }
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect.width) {
      setFloatingPos(null);
      return;
    }
    setFloatingPos({
      top: Math.max(12, rect.top - 46),
      left: Math.max(12, Math.min(window.innerWidth - 320, rect.left)),
    });
  };

  const execFormat = useCallback(
    (command: string, val?: string) => {
      editorRef.current?.focus();
      document.execCommand(command, false, val);
      syncFromDom();
    },
    [syncFromDom]
  );

  useImperativeHandle(
    ref,
    () => ({
      insertSnippet(markdown: string) {
        editorRef.current?.focus();
        document.execCommand('insertHTML', false, markdownToRichHtml(markdown));
        syncFromDom();
      },
      execAction(action: RichToolbarAction) {
        if (readOnly) return;
        switch (action) {
          case 'undo':
            execFormat('undo');
            break;
          case 'redo':
            execFormat('redo');
            break;
          case 'h1':
            execFormat('formatBlock', 'H1');
            break;
          case 'h2':
            execFormat('formatBlock', 'H2');
            break;
          case 'h3':
            execFormat('formatBlock', 'H3');
            break;
          case 'bold':
            execFormat('bold');
            break;
          case 'italic':
            execFormat('italic');
            break;
          case 'underline':
            execFormat('underline');
            break;
          case 'strike':
            execFormat('strikeThrough');
            break;
          case 'highlight':
            execFormat('hiliteColor', '#fef08a');
            break;
          case 'clearFormat':
            execFormat('removeFormat');
            break;
          case 'inlineCode': {
            const txt = window.getSelection()?.toString() || 'code';
            execFormat('insertHTML', `<code>${escapeHtml(txt)}</code>`);
            break;
          }
          case 'bulletList':
            execFormat('insertUnorderedList');
            break;
          case 'orderedList':
            execFormat('insertOrderedList');
            break;
          case 'checklist':
            execFormat('insertHTML', '<p data-task="todo">☐ Task item</p>');
            break;
          case 'blockquote':
            execFormat('formatBlock', 'BLOCKQUOTE');
            break;
          case 'codeBlock': {
            const selected = window.getSelection()?.toString() || '// code';
            execFormat(
              'insertHTML',
              `<pre data-lang="typescript"><code>${escapeHtml(selected)}</code></pre><p><br></p>`
            );
            break;
          }
          case 'calcBlock':
            execFormat(
              'insertHTML',
              '<pre data-lang="calc"><code>price = 50000\nqty = 3\ntotal = price * qty</code></pre><p><br></p>'
            );
            break;
          case 'table':
            execFormat(
              'insertHTML',
              '<table><thead><tr><th>Column 1</th><th>Column 2</th></tr></thead><tbody><tr><td>Value 1</td><td>Value 2</td></tr></tbody></table><p><br></p>'
            );
            break;
          case 'divider':
            execFormat('insertHorizontalRule');
            break;
          case 'link': {
            const url = window.prompt('Enter URL:');
            if (url) execFormat('createLink', url);
            break;
          }
        }
      },
    }),
    [execFormat, readOnly, syncFromDom]
  );

  const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    updateFloatingToolbar();
    if (readOnly) return;

    const sel = window.getSelection();
    const anchor = sel?.anchorNode;
    const text = anchor?.textContent ?? '';

    // Detect "/" slash command trigger on current block
    const slashMatch = text.slice(0, sel?.anchorOffset ?? 0).match(/\/([a-zA-Z0-9-]*)$/);
    if (slashMatch && sel?.rangeCount) {
      const rect = sel.getRangeAt(0).getBoundingClientRect();
      setSlashState({
        query: slashMatch[1],
        position: {
          top: Math.min(window.innerHeight - 290, rect.bottom + 6),
          left: Math.min(window.innerWidth - 300, rect.left),
        },
      });
    } else if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') {
      setSlashState(null);
    }

    // Inline smart calculation when pressing "=" at the end of a math expression
    if (e.key === '=' && anchor && text.trimEnd().endsWith('=')) {
      const evaluated = evaluateInlineCalculationLine(text, lastMarkdownRef.current);
      if (evaluated && anchor.nodeType === Node.TEXT_NODE) {
        anchor.textContent = evaluated;
        syncFromDom();
      }
    }
  };

  const handleSlashSelect = (item: SlashCommandItem) => {
    const sel = window.getSelection();
    if (sel?.anchorNode && sel.anchorNode.nodeType === Node.TEXT_NODE) {
      const txt = sel.anchorNode.textContent ?? '';
      sel.anchorNode.textContent = txt.replace(/\/[a-zA-Z0-9-]*$/, '');
    }
    document.execCommand('insertHTML', false, markdownToRichHtml(item.markdown));
    setSlashState(null);
    syncFromDom();
  };

  return (
    <div className="relative h-full overflow-y-auto">
      {/* Contextual Floating Selection Toolbar */}
      {floatingPos && !readOnly && (
        <div
          role="toolbar"
          aria-label="Text formatting"
          style={{ top: floatingPos.top, left: floatingPos.left }}
          onMouseDown={(e) => e.preventDefault()}
          className="fixed z-50 flex items-center gap-0.5 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-1 shadow-lg"
        >
          <button type="button" title="Bold (Ctrl/Cmd+B)" onClick={() => execFormat('bold')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Bold className="h-3.5 w-3.5" /></button>
          <button type="button" title="Italic (Ctrl/Cmd+I)" onClick={() => execFormat('italic')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Italic className="h-3.5 w-3.5" /></button>
          <button type="button" title="Underline (Ctrl/Cmd+U)" onClick={() => execFormat('underline')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Underline className="h-3.5 w-3.5" /></button>
          <button type="button" title="Strikethrough" onClick={() => execFormat('strikeThrough')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Strikethrough className="h-3.5 w-3.5" /></button>
          <button type="button" title="Highlight" onClick={() => execFormat('hiliteColor', '#fef08a')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Highlighter className="h-3.5 w-3.5" /></button>
          <button type="button" title="Heading 1" onClick={() => execFormat('formatBlock', 'H1')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Heading1 className="h-3.5 w-3.5" /></button>
          <button type="button" title="Heading 2" onClick={() => execFormat('formatBlock', 'H2')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><Heading2 className="h-3.5 w-3.5" /></button>
          <button type="button" title="Bullet List" onClick={() => execFormat('insertUnorderedList')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><List className="h-3.5 w-3.5" /></button>
          <button type="button" title="Numbered List" onClick={() => execFormat('insertOrderedList')} className="rounded p-1.5 hover:bg-[var(--bg-hover)]"><ListOrdered className="h-3.5 w-3.5" /></button>
          <button
            type="button"
            title="Insert Link"
            onClick={() => {
              const url = window.prompt('Enter URL:');
              if (url) execFormat('createLink', url);
            }}
            className="rounded p-1.5 hover:bg-[var(--bg-hover)]"
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Inline Code"
            onClick={() => {
              const txt = window.getSelection()?.toString() ?? 'code';
              execFormat('insertHTML', `<code>${escapeHtml(txt)}</code>`);
            }}
            className="rounded p-1.5 hover:bg-[var(--bg-hover)]"
          >
            <Code className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {slashState && (
        <SlashCommandMenu
          query={slashState.query}
          position={slashState.position}
          onSelect={handleSlashSelect}
          onClose={() => setSlashState(null)}
        />
      )}

      <div
        ref={editorRef}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        onInput={syncFromDom}
        onMouseUp={updateFloatingToolbar}
        onKeyUp={handleKeyUp}
        style={{ fontSize: `${fontSize}px` }}
        aria-label="Rich text document editor"
        className="prose-rich min-h-[60vh] w-full max-w-none leading-7 text-[var(--text-primary)] outline-none [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-2.5 [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--accent-primary)] [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-[var(--bg-sidebar)] [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em] [&_pre]:my-2 [&_pre]:rounded-lg [&_pre]:bg-[var(--bg-sidebar)] [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[var(--border-subtle)] [&_th]:bg-[var(--bg-sidebar)] [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:px-2.5 [&_td]:py-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[var(--accent-primary)] [&_a]:underline"
      />
    </div>
  );
});
