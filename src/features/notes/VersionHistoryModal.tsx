import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { History, RotateCcw, X } from 'lucide-react';
import { versionRepository } from '@/database/repositories';
import { cn } from '@/utils/cn';
import type { NoteVersion } from '@/types/entities';

interface VersionHistoryModalProps {
  noteId: string;
  onRestore: (version: NoteVersion) => Promise<void>;
  onClose: () => void;
}

export function VersionHistoryModal({ noteId, onRestore, onClose }: VersionHistoryModalProps) {
  const versions =
    useLiveQuery(() => versionRepository.getByNoteId(noteId), [noteId]) ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = versions.find((v) => v.id === selectedId) ?? versions[0] ?? null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="Note Version History"
        className="flex h-[75vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Version History ({versions.length})
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close version history"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {versions.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <p className="text-sm font-medium text-stone-600 dark:text-stone-300">
              No saved snapshots yet
            </p>
            <p className="mt-1 text-xs text-stone-400">
              Press Ctrl/Cmd + S or click Save Snapshot to record a version.
            </p>
          </div>
        ) : (
          <div className="flex flex-1 overflow-hidden">
            <div className="w-56 overflow-y-auto border-r border-stone-200 p-2 dark:border-stone-800">
              {versions.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedId(v.id)}
                  className={cn(
                    'w-full rounded-lg px-3 py-2 text-left text-xs transition-colors',
                    selected?.id === v.id
                      ? 'bg-amber-500/15 font-medium text-amber-700 dark:text-amber-300'
                      : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800'
                  )}
                >
                  <div className="font-semibold">Version {v.version}</div>
                  <div className="mt-0.5 text-[11px] opacity-75">
                    {new Date(v.createdAt).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-1 flex-col overflow-hidden p-5">
              {selected && (
                <>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">
                      {selected.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => void onRestore(selected)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore This Version
                    </button>
                  </div>
                  <pre className="flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-4 font-mono text-xs text-stone-800 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-200">
                    {selected.content}
                  </pre>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
