import {
  Bold,
  Braces,
  Calculator,
  CheckSquare,
  ChevronUp,
  Code,
  Eraser,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Sigma,
  Strikethrough,
  Table,
  Underline,
  Undo2,
} from 'lucide-react';
import type { CodeMirrorEditorHandle } from './CodeMirrorEditor';
import type { RichTextEditorHandle, RichToolbarAction } from './RichTextEditor';

type EditableMode = 'rich' | 'editor' | 'split';

interface ToolbarButton {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  modes?: EditableMode[];
  richAction?: RichToolbarAction;
  markdownAction?: (ed: CodeMirrorEditorHandle) => void;
}

interface MarkdownToolbarProps {
  editorMode: EditableMode;
  editorRef: React.RefObject<CodeMirrorEditorHandle | null>;
  richEditorRef: React.RefObject<RichTextEditorHandle | null>;
  onOpenImageModal?: () => void;
  onFormatJson?: () => void;
  onHideToolbar?: () => void;
}

export function MarkdownToolbar({
  editorMode,
  editorRef,
  richEditorRef,
  onOpenImageModal,
  onFormatJson,
  onHideToolbar,
}: MarkdownToolbarProps) {
  const isRich = editorMode === 'rich';

  const allButtons: ToolbarButton[] = [
    {
      id: 'undo',
      label: 'Undo (Ctrl/Cmd+Z)',
      icon: Undo2,
      richAction: 'undo',
      markdownAction: (ed) => ed.undo(),
    },
    {
      id: 'redo',
      label: 'Redo (Ctrl/Cmd+Shift+Z)',
      icon: Redo2,
      richAction: 'redo',
      markdownAction: (ed) => ed.redo(),
    },
    {
      id: 'h1',
      label: 'Heading 1',
      icon: Heading1,
      richAction: 'h1',
      markdownAction: (ed) => ed.prefixLines('# '),
    },
    {
      id: 'h2',
      label: 'Heading 2',
      icon: Heading2,
      richAction: 'h2',
      markdownAction: (ed) => ed.prefixLines('## '),
    },
    {
      id: 'h3',
      label: 'Heading 3',
      icon: Heading3,
      richAction: 'h3',
      markdownAction: (ed) => ed.prefixLines('### '),
    },
    {
      id: 'bold',
      label: 'Bold (Ctrl/Cmd+B)',
      icon: Bold,
      richAction: 'bold',
      markdownAction: (ed) => ed.wrapSelection('**', '**', 'bold'),
    },
    {
      id: 'italic',
      label: 'Italic (Ctrl/Cmd+I)',
      icon: Italic,
      richAction: 'italic',
      markdownAction: (ed) => ed.wrapSelection('*', '*', 'italic'),
    },
    {
      id: 'underline',
      label: 'Underline (Ctrl/Cmd+U)',
      icon: Underline,
      modes: ['rich'],
      richAction: 'underline',
    },
    {
      id: 'strike',
      label: 'Strikethrough',
      icon: Strikethrough,
      richAction: 'strike',
      markdownAction: (ed) => ed.wrapSelection('~~', '~~', 'text'),
    },
    {
      id: 'highlight',
      label: 'Highlight',
      icon: Highlighter,
      modes: ['rich'],
      richAction: 'highlight',
    },
    {
      id: 'inlineCode',
      label: 'Inline Code',
      icon: Code,
      richAction: 'inlineCode',
      markdownAction: (ed) => ed.wrapSelection('`', '`', 'code'),
    },
    {
      id: 'clearFormat',
      label: 'Clear Formatting',
      icon: Eraser,
      modes: ['rich'],
      richAction: 'clearFormat',
    },
    {
      id: 'bulletList',
      label: 'Bullet List',
      icon: List,
      richAction: 'bulletList',
      markdownAction: (ed) => ed.prefixLines('- '),
    },
    {
      id: 'orderedList',
      label: 'Numbered List',
      icon: ListOrdered,
      richAction: 'orderedList',
      markdownAction: (ed) => ed.prefixLines('1. '),
    },
    {
      id: 'indent',
      label: 'Indent (Tab)',
      icon: IndentIncrease,
      richAction: 'indent',
      markdownAction: (ed) => ed.prefixLines('  '),
    },
    {
      id: 'outdent',
      label: 'Outdent (Shift+Tab)',
      icon: IndentDecrease,
      modes: ['rich'],
      richAction: 'outdent',
    },
    {
      id: 'checklist',
      label: 'Checklist',
      icon: CheckSquare,
      richAction: 'checklist',
      markdownAction: (ed) => ed.prefixLines('- [ ] '),
    },
    {
      id: 'blockquote',
      label: 'Blockquote',
      icon: Quote,
      richAction: 'blockquote',
      markdownAction: (ed) => ed.prefixLines('> '),
    },
    {
      id: 'codeBlock',
      label: 'Code Block',
      icon: FileCode2,
      richAction: 'codeBlock',
      markdownAction: (ed) => ed.wrapSelection('\n```typescript\n', '\n```\n', '// code'),
    },
    {
      id: 'calcBlock',
      label: 'Smart Calculation Block',
      icon: Calculator,
      richAction: 'calcBlock',
      markdownAction: (ed) =>
        ed.insertSnippet('\n```calc\nprice = 50000\nqty = 3\ntotal = price * qty\n```\n'),
    },
    {
      id: 'table',
      label: 'Table',
      icon: Table,
      richAction: 'table',
      markdownAction: (ed) =>
        ed.insertSnippet(
          '\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Value 1 | Value 2 |\n'
        ),
    },
    {
      id: 'divider',
      label: 'Horizontal Divider',
      icon: Minus,
      richAction: 'divider',
      markdownAction: (ed) => ed.insertSnippet('\n---\n'),
    },
    {
      id: 'link',
      label: 'Insert Link',
      icon: Link,
      richAction: 'link',
      markdownAction: (ed) => ed.wrapSelection('[', '](https://)', 'link text'),
    },
    {
      id: 'wikiLink',
      label: 'Wiki Link ([[Note]])',
      icon: Link2,
      modes: ['editor', 'split'],
      markdownAction: (ed) => ed.wrapSelection('[[', ']]', 'Note Title'),
    },
    {
      id: 'mathFormula',
      label: 'Math Formula ($$)',
      icon: Sigma,
      modes: ['editor', 'split'],
      markdownAction: (ed) => ed.wrapSelection('$$', '$$', 'E = mc^2'),
    },
  ];

  const visibleButtons = allButtons.filter(
    (btn) => !btn.modes || btn.modes.includes(editorMode)
  );

  const handleTrigger = (btn: ToolbarButton) => {
    if (isRich && btn.richAction) {
      richEditorRef.current?.execAction(btn.richAction);
    } else if (!isRich && btn.markdownAction && editorRef.current) {
      btn.markdownAction(editorRef.current);
    }
  };

  return (
    <div
      role="toolbar"
      aria-label="Formatting toolbar"
      className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-1.5"
    >
      <div className="flex flex-wrap items-center gap-0.5">
        {visibleButtons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.id}
              type="button"
              title={btn.label}
              aria-label={btn.label}
              onMouseDown={(e) => {
                // Keep text selection alive in Rich Text mode when clicking toolbar buttons
                if (isRich) e.preventDefault();
              }}
              onClick={() => handleTrigger(btn)}
              className="rounded-[var(--ui-radius-sm)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
        {onFormatJson && (
          <button
            type="button"
            title="Format JSON (pretty-print JSON in note or selection)"
            aria-label="Format JSON"
            onClick={onFormatJson}
            className="rounded-[var(--ui-radius-sm)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <Braces className="h-4 w-4" />
          </button>
        )}
        {onOpenImageModal && (
          <button
            type="button"
            title="Insert Image"
            aria-label="Insert Image"
            onClick={onOpenImageModal}
            className="rounded-[var(--ui-radius-sm)] p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <ImageIcon className="h-4 w-4" />
          </button>
        )}
      </div>

      {onHideToolbar && (
        <button
          type="button"
          title="Hide formatting toolbar"
          aria-label="Hide formatting toolbar"
          onClick={onHideToolbar}
          className="shrink-0 rounded-[var(--ui-radius-sm)] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
