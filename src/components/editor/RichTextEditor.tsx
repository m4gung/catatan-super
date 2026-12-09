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
  | 'alphaList'
  | 'romanList'
  | 'indent'
  | 'outdent'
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
  liveMarkdownShortcuts?: boolean;
  autoPairBrackets?: boolean;
  enableSlashCommands?: boolean;
}

const AUTO_PAIRS: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
  '`': '`',
  '"': '"',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatInlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(\*\*|__)([^*_]+)\1/g, '<strong>$2</strong>')
    .replace(/(\*|_)([^*_]+)\1/g, '<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

/**
 * Converts Markdown source into structured HTML, preserving nested lists and checklists.
 */
export function markdownToRichHtml(md: string): string {
  if (!md.trim()) return '<p><br></p>';
  const lines = md.split(/\r?\n/);
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuf: string[] = [];

  const listStack: { type: 'ul' | 'ol'; indent: number }[] = [];

  const closeListsTo = (targetIndent: number) => {
    while (listStack.length > 0 && listStack[listStack.length - 1].indent >= targetIndent) {
      const popped = listStack.pop()!;
      out.push(`</${popped.type}>`);
    }
  };

  const flushCode = () => {
    out.push(
      `<pre data-lang="${escapeHtml(codeLang)}"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`
    );
    codeBuf = [];
    codeLang = '';
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeListsTo(-1);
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

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      closeListsTo(-1);
      const lvl = headingMatch[1].length;
      out.push(`<h${lvl}>${formatInlineMarkdown(headingMatch[2])}</h${lvl}>`);
      continue;
    }

    if (/^>\s*/.test(line)) {
      closeListsTo(-1);
      out.push(`<blockquote>${formatInlineMarkdown(line.replace(/^>\s*/, ''))}</blockquote>`);
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      closeListsTo(-1);
      out.push('<hr>');
      continue;
    }

    const taskMatch = line.match(/^(\s*)[-*+]\s+\[([ xX])\]\s*(.*)$/);
    if (taskMatch) {
      closeListsTo(-1);
      const level = Math.floor(taskMatch[1].length / 2);
      const checked = taskMatch[2].toLowerCase() === 'x';
      const padStyle = level > 0 ? ` style="margin-left:${level * 24}px"` : '';
      out.push(
        `<p data-task="${checked ? 'done' : 'todo'}" data-level="${level}"${padStyle}>${checked ? '☑' : '☐'} ${formatInlineMarkdown(taskMatch[3])}</p>`
      );
      continue;
    }

    const ulMatch = line.match(/^(\s*)[-*+]\s+(.*)$/);
    if (ulMatch) {
      const indent = ulMatch[1].length;
      while (listStack.length > 0 && listStack[listStack.length - 1].indent > indent) {
        out.push(`</${listStack.pop()!.type}>`);
      }
      const top = listStack[listStack.length - 1];
      if (!top || indent > top.indent || top.type !== 'ul') {
        if (top && indent === top.indent && top.type !== 'ul') {
          out.push(`</${listStack.pop()!.type}>`);
        }
        listStack.push({ type: 'ul', indent });
        out.push('<ul>');
      }
      out.push(`<li>${formatInlineMarkdown(ulMatch[2])}</li>`);
      continue;
    }

    const olMatch = line.match(/^(\s*)\d+\.\s+(.*)$/);
    if (olMatch) {
      const indent = olMatch[1].length;
      while (listStack.length > 0 && listStack[listStack.length - 1].indent > indent) {
        out.push(`</${listStack.pop()!.type}>`);
      }
      const top = listStack[listStack.length - 1];
      if (!top || indent > top.indent || top.type !== 'ol') {
        if (top && indent === top.indent && top.type !== 'ol') {
          out.push(`</${listStack.pop()!.type}>`);
        }
        listStack.push({ type: 'ol', indent });
        out.push('<ol>');
      }
      out.push(`<li>${formatInlineMarkdown(olMatch[2])}</li>`);
      continue;
    }

    closeListsTo(-1);
    if (!line.trim()) {
      out.push('<p><br></p>');
    } else {
      out.push(`<p>${formatInlineMarkdown(line)}</p>`);
    }
  }
  closeListsTo(-1);
  if (inCode) flushCode();

  return out.join('');
}

function getCurrentBlockElement(root: HTMLElement | null): HTMLElement | null {
  const sel = window.getSelection();
  if (!sel || !sel.anchorNode || !root?.contains(sel.anchorNode)) return null;
  let node: Node | null = sel.anchorNode;
  while (node && node !== root) {
    if (node instanceof HTMLElement && /^(P|DIV|H[1-6]|LI|BLOCKQUOTE)$/.test(node.tagName)) {
      return node;
    }
    node = node.parentNode;
  }
  return null;
}

export const RichTextEditor = forwardRef<RichTextEditorHandle, RichTextEditorProps>(
  function RichTextEditor(
    {
      value,
      onChange,
      readOnly = false,
      fontSize = 15,
      liveMarkdownShortcuts = true,
      autoPairBrackets = true,
      enableSlashCommands = true,
    },
    ref
  ) {
    const editorRef = useRef<HTMLDivElement>(null);
    const lastMarkdownRef = useRef<string>(value);
    const [floatingPos, setFloatingPos] = useState<{ top: number; left: number } | null>(null);
    const [slashState, setSlashState] = useState<{
      query: string;
      position: { top: number; left: number };
    } | null>(null);

    const turndown = useMemo(() => {
      const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-' });
      td.addRule('taskParagraph', {
        filter: (node) => node.nodeName === 'P' && (node as HTMLElement).hasAttribute('data-task'),
        replacement: (content, node) => {
          const el = node as HTMLElement;
          const done = el.getAttribute('data-task') === 'done';
          const level = Number(el.getAttribute('data-level') ?? '0');
          const prefix = '  '.repeat(Math.max(0, level));
          const clean = content.replace(/^[☑☐]\s*/, '');
          return `${prefix}- [${done ? 'x' : ' '}] ${clean}\n`;
        },
      });
      return td;
    }, []);

    useEffect(() => {
      const el = editorRef.current;
      if (!el) return;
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

    const execFormat = useCallback(
      (command: string, val?: string) => {
        editorRef.current?.focus();
        document.execCommand(command, false, val);
        syncFromDom();
      },
      [syncFromDom]
    );

    const applyListStyle = useCallback(
      (listStyleType: 'lower-alpha' | 'lower-roman') => {
        editorRef.current?.focus();
        document.execCommand('insertOrderedList', false);
        const block = getCurrentBlockElement(editorRef.current);
        const ol = block?.closest('ol');
        if (ol) {
          ol.style.listStyleType = listStyleType;
        }
        syncFromDom();
      },
      [syncFromDom]
    );

    const adjustTaskIndent = useCallback(
      (delta: number): boolean => {
        const block = getCurrentBlockElement(editorRef.current);
        if (!block || !block.hasAttribute('data-task')) return false;
        const current = Number(block.getAttribute('data-level') ?? '0');
        const next = Math.max(0, Math.min(6, current + delta));
        block.setAttribute('data-level', String(next));
        block.style.marginLeft = `${next * 24}px`;
        syncFromDom();
        return true;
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
            case 'alphaList':
              applyListStyle('lower-alpha');
              break;
            case 'romanList':
              applyListStyle('lower-roman');
              break;
            case 'indent':
              if (!adjustTaskIndent(1)) execFormat('indent');
              break;
            case 'outdent':
              if (!adjustTaskIndent(-1)) execFormat('outdent');
              break;
            case 'checklist':
              execFormat('insertHTML', '<p data-task="todo" data-level="0">☐ Task item</p>');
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
      [adjustTaskIndent, applyListStyle, execFormat, readOnly, syncFromDom]
    );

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

    const tryLiveBlockTransform = (): boolean => {
      const block = getCurrentBlockElement(editorRef.current);
      if (!block || block.tagName === 'LI') return false;
      const text = block.textContent ?? '';

      const hMatch = text.match(/^(#{1,6})\s(.*)$/);
      if (hMatch) {
        const tag = `H${hMatch[1].length}`;
        block.textContent = hMatch[2];
        document.execCommand('formatBlock', false, tag);
        return true;
      }

      if (/^>\s/.test(text)) {
        block.textContent = text.replace(/^>\s/, '');
        document.execCommand('formatBlock', false, 'BLOCKQUOTE');
        return true;
      }

      if (/^[-*+]\s\[([ xX])\]\s/.test(text)) {
        const done = /\[[xX]\]/.test(text);
        const body = text.replace(/^[-*+]\s\[[ xX]\]\s/, '');
        block.setAttribute('data-task', done ? 'done' : 'todo');
        block.setAttribute('data-level', '0');
        block.textContent = `${done ? '☑' : '☐'} ${body}`;
        return true;
      }

      if (/^[-*+]\s/.test(text)) {
        block.textContent = text.replace(/^[-*+]\s/, '');
        document.execCommand('insertUnorderedList', false);
        return true;
      }

      if (/^1\.\s/.test(text)) {
        block.textContent = text.replace(/^1\.\s/, '');
        document.execCommand('insertOrderedList', false);
        return true;
      }

      if (text.trim() === '---') {
        block.outerHTML = '<hr><p><br></p>';
        return true;
      }

      const fenceMatch = text.trim().match(/^```([a-zA-Z0-9_-]*)$/);
      if (fenceMatch) {
        const lang = fenceMatch[1] || 'plaintext';
        block.outerHTML = `<pre data-lang="${escapeHtml(lang)}"><code>// ${escapeHtml(lang)}</code></pre><p><br></p>`;
        return true;
      }

      return false;
    };

    const tryLiveInlineTransform = (): boolean => {
      const sel = window.getSelection();
      const node = sel?.anchorNode;
      if (!node || node.nodeType !== Node.TEXT_NODE) return false;
      const text = node.textContent ?? '';

      const rules: [RegExp, (m: RegExpExecArray) => string][] = [
        [/(\*\*|__)([^*_]+)\1$/, (m) => `<strong>${escapeHtml(m[2])}</strong>&nbsp;`],
        [/(\*|_)([^*_]+)\1$/, (m) => `<em>${escapeHtml(m[2])}</em>&nbsp;`],
        [/~~([^~]+)~~$/, (m) => `<s>${escapeHtml(m[1])}</s>&nbsp;`],
        [/`([^`]+)`$/, (m) => `<code>${escapeHtml(m[1])}</code>&nbsp;`],
      ];

      for (const [regex, buildHtml] of rules) {
        const match = regex.exec(text);
        if (match && sel.rangeCount) {
          const range = document.createRange();
          range.setStart(node, match.index);
          range.setEnd(node, match.index + match[0].length);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('insertHTML', false, buildHtml(match));
          return true;
        }
      }
      return false;
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (readOnly) return;

      // Keep Tab inside the editor for Apple Notes-style multilevel indentation
      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
          if (!adjustTaskIndent(-1)) execFormat('outdent');
        } else {
          if (!adjustTaskIndent(1)) execFormat('indent');
        }
        return;
      }

      if (autoPairBrackets && e.key in AUTO_PAIRS && !e.ctrlKey && !e.metaKey) {
        const sel = window.getSelection();
        if (sel && sel.isCollapsed && sel.rangeCount) {
          e.preventDefault();
          const close = AUTO_PAIRS[e.key];
          const range = sel.getRangeAt(0);
          const textNode = document.createTextNode(`${e.key}${close}`);
          range.insertNode(textNode);
          range.setStart(textNode, 1);
          range.setEnd(textNode, 1);
          sel.removeAllRanges();
          sel.addRange(range);
          syncFromDom();
        }
      }
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
      updateFloatingToolbar();
      if (readOnly) return;

      if (liveMarkdownShortcuts && (e.key === ' ' || e.key === 'Enter')) {
        const transformedBlock = tryLiveBlockTransform();
        const transformedInline = !transformedBlock && tryLiveInlineTransform();
        if (transformedBlock || transformedInline) {
          syncFromDom();
        }
      }

      const sel = window.getSelection();
      const anchor = sel?.anchorNode;
      const text = anchor?.textContent ?? '';

      if (enableSlashCommands) {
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
      } else {
        setSlashState(null);
      }

      if (e.key === '=' && anchor && text.trimEnd().endsWith('=')) {
        const evaluated = evaluateInlineCalculationLine(text, lastMarkdownRef.current);
        if (evaluated && anchor.nodeType === Node.TEXT_NODE) {
          anchor.textContent = evaluated;
          syncFromDom();
        }
      }
    };

    const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (readOnly) return;
      const target = e.target as HTMLElement | null;
      const taskEl = target?.closest<HTMLElement>('p[data-task]');
      if (!taskEl) return;

      // Toggle checklist when clicking near the leading checkbox glyph
      const rect = taskEl.getBoundingClientRect();
      if (e.clientX - rect.left <= 28) {
        e.preventDefault();
        const isDone = taskEl.getAttribute('data-task') === 'done';
        taskEl.setAttribute('data-task', isDone ? 'todo' : 'done');
        if (taskEl.textContent) {
          taskEl.textContent = taskEl.textContent.replace(/^[☑☐]/, isDone ? '☐' : '☑');
        }
        syncFromDom();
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
          onClick={handleEditorClick}
          onMouseUp={updateFloatingToolbar}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          style={{ fontSize: `${fontSize}px` }}
          aria-label="Rich text document editor"
          className="prose-rich min-h-[60vh] w-full max-w-none leading-7 text-[var(--text-primary)] outline-none [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:mt-2.5 [&_h3]:mb-1 [&_h3]:text-lg [&_h3]:font-semibold [&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--accent-primary)] [&_blockquote]:pl-3 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-[var(--bg-sidebar)] [&_code]:px-1 [&_code]:font-mono [&_code]:text-[0.9em] [&_pre]:my-2 [&_pre]:rounded-lg [&_pre]:bg-[var(--bg-sidebar)] [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-[var(--border-subtle)] [&_th]:bg-[var(--bg-sidebar)] [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:text-left [&_td]:border [&_td]:border-[var(--border-subtle)] [&_td]:px-2.5 [&_td]:py-1.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul_ul]:list-[circle] [&_ul_ul_ul]:list-[square] [&_ol]:list-decimal [&_ol]:pl-6 [&_p[data-task]]:cursor-pointer [&_p[data-task='done']]:text-[var(--text-muted)] [&_p[data-task='done']]:line-through [&_a]:text-[var(--accent-primary)] [&_a]:underline"
        />
      </div>
    );
  }
);
