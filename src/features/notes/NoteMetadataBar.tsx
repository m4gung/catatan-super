import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Folder, Hash, Plus, X } from 'lucide-react';
import { db } from '@/database/db';
import { noteRepository } from '@/database/repositories';
import type { Note, NoteFormat } from '@/types/entities';

const FORMAT_OPTIONS: { value: NoteFormat; label: string }[] = [
  { value: 'markdown', label: 'Markdown' },
  { value: 'plain', label: 'Plain Text' },
  { value: 'checklist', label: 'Checklist' },
  { value: 'code', label: 'Code Note' },
  { value: 'technical-doc', label: 'Tech Doc' },
];

export function NoteMetadataBar({ note, disabled }: { note: Note; disabled?: boolean }) {
  const folders = useLiveQuery(() => db.folders.orderBy('sortOrder').toArray(), []) ?? [];
  const [tagInput, setTagInput] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tagInput.trim().replace(/^#/, '').toLowerCase();
    if (cleaned && !note.tags.includes(cleaned)) {
      await noteRepository.update(note.id, { tags: [...note.tags, cleaned] });
    }
    setTagInput('');
    setIsAddingTag(false);
  };

  const handleRemoveTag = async (tagToRemove: string) => {
    await noteRepository.update(note.id, {
      tags: note.tags.filter((t) => t !== tagToRemove),
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 px-6 py-2 text-xs md:px-10 dark:border-stone-800/80">
      {/* Folder Selector */}
      <label className="inline-flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
        <Folder className="h-3.5 w-3.5 text-amber-500" />
        <select
          aria-label="Note folder"
          disabled={disabled}
          value={note.folderId ?? ''}
          onChange={(e) =>
            void noteRepository.update(note.id, {
              folderId: e.target.value || null,
            })
          }
          className="rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-stone-700 focus:outline-none dark:bg-stone-900 dark:text-stone-300"
        >
          <option value="">Quick Notes (No Folder)</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </label>

      {/* Format Selector */}
      <select
        aria-label="Note format"
        disabled={disabled}
        value={note.format}
        onChange={(e) =>
          void noteRepository.update(note.id, {
            format: e.target.value as NoteFormat,
          })
        }
        className="rounded-md bg-stone-100 px-2 py-1 text-xs font-medium text-stone-700 focus:outline-none dark:bg-stone-900 dark:text-stone-300"
      >
        {FORMAT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <span className="text-stone-300 dark:text-stone-700">|</span>

      {/* Tags */}
      <div className="flex flex-wrap items-center gap-1.5">
        {note.tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
          >
            <Hash className="h-3 w-3" />
            {tag}
            {!disabled && (
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => void handleRemoveTag(tag)}
                className="ml-0.5 rounded-full hover:text-amber-900 dark:hover:text-amber-100"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        ))}

        {!disabled &&
          (isAddingTag ? (
            <form onSubmit={handleAddTag} className="inline-flex items-center">
              <input
                type="text"
                autoFocus
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onBlur={() => {
                  if (!tagInput.trim()) setIsAddingTag(false);
                }}
                placeholder="tag-name"
                className="w-24 rounded-full border border-amber-400 bg-white px-2.5 py-0.5 text-xs text-stone-900 outline-none dark:bg-stone-900 dark:text-stone-100"
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setIsAddingTag(true)}
              className="inline-flex items-center gap-1 rounded-full border border-dashed border-stone-300 px-2 py-0.5 text-xs text-stone-500 hover:border-amber-400 hover:text-amber-600 dark:border-stone-700 dark:text-stone-400"
            >
              <Plus className="h-3 w-3" />
              Add tag
            </button>
          ))}
      </div>
    </div>
  );
}
