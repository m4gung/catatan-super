import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { FileText, Moon, Plus, Search, Settings, Sun, X } from 'lucide-react';
import { db } from '@/database/db';
import { noteRepository } from '@/database/repositories';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { cn } from '@/utils/cn';

export function CommandPalette() {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setSelectedNoteId,
    setActiveSection,
  } = useAppStore();
  const { settings, setTheme } = useSettingsStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];

  const activeNotes = useMemo(
    () => notes.filter((n) => n.deletedAt === null && !n.isArchived),
    [notes]
  );

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();

    const commands = [
      {
        id: 'cmd-new-note',
        label: 'New Note',
        hint: 'Create a blank note',
        icon: Plus,
        action: async () => {
          const created = await noteRepository.create({ title: 'Untitled Note' });
          setActiveSection('all');
          setSelectedNoteId(created.id);
        },
      },
      {
        id: 'cmd-toggle-theme',
        label: `Switch Theme (Current: ${settings.theme})`,
        hint: 'Toggle Light / Dark / System',
        icon: settings.theme === 'dark' ? Sun : Moon,
        action: async () => {
          const next = settings.theme === 'dark' ? 'light' : 'dark';
          await setTheme(next);
        },
      },
      {
        id: 'cmd-settings',
        label: 'Open Settings',
        hint: 'Preferences & local storage',
        icon: Settings,
        action: async () => {
          setActiveSection('settings');
        },
      },
    ];

    const matchingCommands = q
      ? commands.filter((c) => c.label.toLowerCase().includes(q))
      : commands;

    const matchingNotes = activeNotes
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 8)
      .map((n) => ({
        id: `note-${n.id}`,
        label: n.title || 'Untitled Note',
        hint: n.tags.length > 0 ? n.tags.map((t) => `#${t}`).join(' ') : 'Note',
        icon: FileText,
        action: async () => {
          setActiveSection('all');
          setSelectedNoteId(n.id);
        },
      }));

    return [...matchingCommands, ...matchingNotes];
  }, [query, activeNotes, settings.theme, setActiveSection, setSelectedNoteId, setTheme]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, isCommandPaletteOpen]);

  if (!isCommandPaletteOpen) return null;

  const close = () => {
    setQuery('');
    setCommandPaletteOpen(false);
  };

  const runSelected = async (index: number) => {
    const item = items[index];
    if (!item) return;
    await item.action();
    close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[15vh] backdrop-blur-xs"
      onClick={close}
    >
      <div
        role="dialog"
        aria-label="Command Palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center border-b border-stone-200 px-4 dark:border-stone-800">
          <Search className="h-4 w-4 text-amber-500" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                close();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => Math.min(i + 1, items.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(i - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                void runSelected(selectedIndex);
              }
            }}
            placeholder="Search notes or run a command..."
            className="w-full bg-transparent px-3 py-3.5 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none dark:text-stone-100"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={close}
            className="rounded p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-8 text-center text-sm text-stone-400">No matching notes or commands</p>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => void runSelected(idx)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                    active
                      ? 'bg-amber-500/15 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200'
                      : 'text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800'
                  )}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0 text-amber-500" />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="ml-3 shrink-0 text-xs text-stone-400 dark:text-stone-500">
                    {item.hint}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
