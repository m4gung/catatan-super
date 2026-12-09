import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Calendar,
  CheckSquare,
  Code2,
  GitBranch,
  Heading1,
  Heading2,
  List,
  MessageSquareQuote,
  Minus,
  Sparkles,
  Table,
} from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SlashCommandItem {
  id: string;
  label: string;
  hint: string;
  markdown: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  { id: 'h1', label: 'Heading 1', hint: 'Large section title', markdown: '# ', icon: Heading1 },
  { id: 'h2', label: 'Heading 2', hint: 'Medium section heading', markdown: '## ', icon: Heading2 },
  { id: 'todo', label: 'Checklist / To-Do', hint: 'Interactive task item', markdown: '- [ ] ', icon: CheckSquare },
  { id: 'bullet', label: 'Bullet List', hint: 'Unordered list', markdown: '- ', icon: List },
  {
    id: 'calc',
    label: 'Smart Calculation Block',
    hint: 'Live reactive formulas & currency',
    markdown: '```calc\nprice = 50000\nqty = 3\ntotal = price * qty\n```\n',
    icon: Calculator,
  },
  {
    id: 'table',
    label: 'Table',
    hint: 'Structured 3-column table',
    markdown: '| Item | Qty | Notes |\n| --- | --- | --- |\n| Sample | 1 | Details |\n',
    icon: Table,
  },
  {
    id: 'callout',
    label: 'Callout / Note',
    hint: 'Highlighted note block',
    markdown: '> **Note:** ',
    icon: MessageSquareQuote,
  },
  {
    id: 'code',
    label: 'Code Block',
    hint: 'Syntax-highlighted code',
    markdown: '```typescript\n// code here\n```\n',
    icon: Code2,
  },
  {
    id: 'mermaid',
    label: 'Mermaid Diagram',
    hint: 'Flowchart, sequence, ERD',
    markdown: '```mermaid\nflowchart LR\n  A[Start] --> B[Done]\n```\n',
    icon: GitBranch,
  },
  {
    id: 'plantuml',
    label: 'PlantUML Diagram',
    hint: 'UML sequence / class diagram',
    markdown: '```plantuml\n@startuml\nUser -> System: Request\nSystem --> User: Response\n@enduml\n```\n',
    icon: Sparkles,
  },
  {
    id: 'date',
    label: 'Today Date',
    hint: 'Insert YYYY-MM-DD',
    markdown: new Date().toISOString().slice(0, 10),
    icon: Calendar,
  },
  { id: 'divider', label: 'Divider', hint: 'Horizontal line', markdown: '\n---\n', icon: Minus },
];

interface SlashCommandMenuProps {
  query: string;
  position: { top: number; left: number };
  onSelect: (item: SlashCommandItem) => void;
  onClose: () => void;
}

export function SlashCommandMenu({ query, position, onSelect, onClose }: SlashCommandMenuProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (filtered.length === 0) {
        if (e.key === 'Escape') onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        onSelect(filtered[selectedIndex]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [filtered, selectedIndex, onSelect, onClose]);

  return (
    <div
      role="listbox"
      aria-label="Insert block"
      style={{ top: position.top, left: position.left }}
      className="fixed z-50 w-72 max-h-72 overflow-y-auto rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-1.5 shadow-xl"
    >
      <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        Insert Block {query ? `(/${query})` : ''}
      </div>
      {filtered.length === 0 ? (
        <div className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
          No matching block
        </div>
      ) : (
        filtered.map((item, idx) => {
          const Icon = item.icon;
          const active = idx === selectedIndex;
          return (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={active}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(item);
              }}
              className={cn(
                'flex w-full items-center gap-2.5 rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-left transition-colors',
                active ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]' : 'hover:bg-[var(--bg-hover)]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {item.label}
                </div>
                <div className="truncate text-[10px] text-[var(--text-muted)]">{item.hint}</div>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
