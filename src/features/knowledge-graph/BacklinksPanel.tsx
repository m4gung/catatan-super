import { useLiveQuery } from 'dexie-react-hooks';
import { Link2, Sparkles } from 'lucide-react';
import { getBacklinks, getRelatedNotes } from '@/services/knowledgeService';
import { useAppStore } from '@/stores/useAppStore';
import type { Note } from '@/types/entities';

export function BacklinksPanel({ note }: { note: Note }) {
  const setSelectedNoteId = useAppStore((s) => s.setSelectedNoteId);

  const backlinks = useLiveQuery(() => getBacklinks(note), [note.id, note.title]) ?? [];
  const related = useLiveQuery(() => getRelatedNotes(note), [note.id, note.tags.join(',')]) ?? [];

  if (backlinks.length === 0 && related.length === 0) return null;

  return (
    <div className="no-print border-t border-stone-100 bg-stone-50/60 px-6 py-2.5 text-xs md:px-10 dark:border-stone-800/80 dark:bg-stone-900/40">
      <div className="flex flex-wrap items-center gap-4">
        {backlinks.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-medium text-stone-500">
              <Link2 className="h-3.5 w-3.5 text-amber-500" />
              Backlinks:
            </span>
            {backlinks.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedNoteId(b.id)}
                className="rounded-md bg-amber-500/10 px-2 py-0.5 font-medium text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
              >
                {b.title}
              </button>
            ))}
          </div>
        )}

        {related.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-medium text-stone-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Related:
            </span>
            {related.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedNoteId(r.id)}
                className="rounded-md bg-stone-200/70 px-2 py-0.5 text-stone-700 hover:bg-stone-300/70 dark:bg-stone-800 dark:text-stone-300"
              >
                {r.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
