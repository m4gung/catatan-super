import {
  Bold,
  CheckSquare,
  Code,
  FileCode2,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  Quote,
  Sigma,
  Table,
} from 'lucide-react';
import type { CodeMirrorEditorHandle } from './CodeMirrorEditor';

interface MarkdownToolbarProps {
  editorRef: React.RefObject<CodeMirrorEditorHandle | null>;
  onOpenImageModal?: () => void;
}

export function MarkdownToolbar({ editorRef, onOpenImageModal }: MarkdownToolbarProps) {
  const buttons = [
    {
      label: 'Heading',
      icon: Heading2,
      action: () => editorRef.current?.prefixLines('## '),
    },
    {
      label: 'Bold (Ctrl/Cmd+B)',
      icon: Bold,
      action: () => editorRef.current?.wrapSelection('**', '**', 'bold'),
    },
    {
      label: 'Italic (Ctrl/Cmd+I)',
      icon: Italic,
      action: () => editorRef.current?.wrapSelection('*', '*', 'italic'),
    },
    {
      label: 'Inline Code',
      icon: Code,
      action: () => editorRef.current?.wrapSelection('`', '`', 'code'),
    },
    {
      label: 'Bullet List',
      icon: List,
      action: () => editorRef.current?.prefixLines('- '),
    },
    {
      label: 'Checklist',
      icon: CheckSquare,
      action: () => editorRef.current?.prefixLines('- [ ] '),
    },
    {
      label: 'Blockquote',
      icon: Quote,
      action: () => editorRef.current?.prefixLines('> '),
    },
    {
      label: 'Code Block',
      icon: FileCode2,
      action: () =>
        editorRef.current?.wrapSelection('\n```typescript\n', '\n```\n', '// code'),
    },
    {
      label: 'Table',
      icon: Table,
      action: () =>
        editorRef.current?.insertSnippet(
          '\n| Column 1 | Column 2 |\n| :--- | :--- |\n| Value 1 | Value 2 |\n'
        ),
    },
    {
      label: 'Wiki Link',
      icon: Link2,
      action: () => editorRef.current?.wrapSelection('[[', ']]', 'Note Title'),
    },
    {
      label: 'Math Formula',
      icon: Sigma,
      action: () => editorRef.current?.wrapSelection('$$', '$$', 'E = mc^2'),
    },
    ...(onOpenImageModal
      ? [
          {
            label: 'Insert Image',
            icon: ImageIcon,
            action: onOpenImageModal,
          },
        ]
      : []),
  ];

  return (
    <div
      role="toolbar"
      aria-label="Markdown formatting"
      className="flex flex-wrap items-center gap-0.5 border-b border-stone-100 bg-stone-50/70 px-4 py-1.5 dark:border-stone-800/80 dark:bg-stone-900/50"
    >
      {buttons.map((btn) => {
        const Icon = btn.icon;
        return (
          <button
            key={btn.label}
            type="button"
            title={btn.label}
            aria-label={btn.label}
            onClick={btn.action}
            className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-200/70 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100"
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}
