import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckSquare, ExternalLink, Search } from 'lucide-react';
import { db } from '@/database/db';
import { noteRepository } from '@/database/repositories';
import { toggleMarkdownCheckboxAtLine } from '@/services/markdownService';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/utils/cn';

interface ExtractedTask {
  noteId: string;
  noteTitle: string;
  lineIndex: number;
  text: string;
  done: boolean;
}

type TaskFilter = 'all' | 'pending' | 'done';

export function TasksView() {
  const { setActiveSection, setSelectedNoteId } = useAppStore();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [query, setQuery] = useState('');

  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const activeNotes = useMemo(
    () => notes.filter((n) => n.deletedAt === null && !n.isArchived),
    [notes]
  );

  const tasks = useMemo<ExtractedTask[]>(() => {
    const out: ExtractedTask[] = [];
    const regex = /^(\s*(?:>\s*)*(?:[-*+]|\d+\.)\s+\[)([ xX])(\]\s*(.*))$/;

    for (const note of activeNotes) {
      const lines = note.content.split(/\r?\n/);
      let inCode = false;
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
          inCode = !inCode;
          return;
        }
        if (inCode) return;

        const match = line.match(regex);
        if (match) {
          out.push({
            noteId: note.id,
            noteTitle: note.title || 'Untitled Note',
            lineIndex: idx,
            text: match[4].trim() || '(empty task)',
            done: match[2].toLowerCase() === 'x',
          });
        }
      });
    }
    return out;
  }, [activeNotes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filter === 'pending' && t.done) return false;
      if (filter === 'done' && !t.done) return false;
      if (!q) return true;
      return t.text.toLowerCase().includes(q) || t.noteTitle.toLowerCase().includes(q);
    });
  }, [tasks, filter, query]);

  const pendingCount = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.length - pendingCount;

  const handleToggleTask = async (task: ExtractedTask) => {
    const target = activeNotes.find((n) => n.id === task.noteId);
    if (!target) return;
    const next = toggleMarkdownCheckboxAtLine(target.content, task.lineIndex, false);
    await noteRepository.update(target.id, { content: next });
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[var(--bg-app)] p-6 pb-20 md:p-10 md:pb-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-[var(--text-primary)]">
              <CheckSquare className="h-6 w-6 text-[var(--accent-primary)]" />
              Tasks Hub
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {pendingCount} pending, {doneCount} completed across {activeNotes.length} active notes.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-1">
            {(
              [
                { id: 'all', label: `All (${tasks.length})` },
                { id: 'pending', label: `Pending (${pendingCount})` },
                { id: 'done', label: `Done (${doneCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={cn(
                  'rounded-[var(--ui-radius-sm)] px-2.5 py-1 text-xs font-medium transition-colors',
                  filter === tab.id
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tasks or note titles..."
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-10 text-center">
            <p className="text-sm font-medium text-[var(--text-secondary)]">No tasks found</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Add checklist items (- [ ] Task) in any note to track them here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)] rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)]">
            {filtered.map((task) => (
              <div
                key={`${task.noteId}:${task.lineIndex}`}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => void handleToggleTask(task)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--accent-primary)]"
                  />
                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-sm',
                        task.done
                          ? 'text-[var(--text-muted)] line-through'
                          : 'text-[var(--text-primary)]'
                      )}
                    >
                      {task.text}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {task.noteTitle} · Line {task.lineIndex + 1}
                    </p>
                  </div>
                </label>
                <button
                  type="button"
                  title="Open source note"
                  onClick={() => {
                    setActiveSection('all');
                    setSelectedNoteId(task.noteId);
                  }}
                  className="shrink-0 rounded-[var(--ui-radius-sm)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
