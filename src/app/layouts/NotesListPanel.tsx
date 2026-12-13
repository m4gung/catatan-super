import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowUpDown,
  KeyRound,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { db } from '@/database/db';
import { noteRepository } from '@/database/repositories';
import { VaultGateModal } from '@/features/security/VaultGateModal';
import {
  decryptNoteFromStorage,
  encryptNoteForStorage,
} from '@/services/security/noteEncryptionService';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useVaultStore } from '@/stores/useVaultStore';
import { cn } from '@/utils/cn';

type SortOption = 'updatedAt' | 'createdAt' | 'title';

function formatRelativeDate(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function getPreviewText(content: string): string {
  const cleaned = content
    .replace(/^#+\s+/gm, '')
    .replace(/```[\s\S]*?```/g, '[code]')
    .replace(/[*_`~>-]/g, '')
    .trim();
  return cleaned.slice(0, 90) || 'No additional text';
}

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={i}
            className="rounded bg-[var(--accent-soft)] px-0.5 font-medium text-[var(--text-primary)]"
          >
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
}

export function NotesListPanel({
  onOpenSidebar,
  isSidebarCollapsed,
  onExpandSidebar,
  onCollapseList,
}: {
  onOpenSidebar?: () => void;
  isSidebarCollapsed?: boolean;
  onExpandSidebar?: () => void;
  onCollapseList?: () => void;
}) {
  const {
    activeSection,
    activeFolderId,
    activeTag,
    selectedNoteId,
    searchQuery,
    setSelectedNoteId,
    setSearchQuery,
  } = useAppStore();

  const [sortBy, setSortBy] = useState<SortOption>('updatedAt');
  const [showVaultGateForCred, setShowVaultGateForCred] = useState(false);
  const [decryptedTitles, setDecryptedTitles] = useState<Record<string, string>>({});
  const uiDensity = useSettingsStore((s) => s.settings.uiDensity ?? 'comfortable');
  const dek = useVaultStore((s) => s.dek);

  const allNotes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const folders = useLiveQuery(() => db.folders.toArray(), []) ?? [];

  useEffect(() => {
    if (!dek) {
      setDecryptedTitles({});
      return;
    }
    const legacyLocked = allNotes.filter(
      (n) =>
        n.isLocked &&
        n.encryptedEnvelope &&
        (n.title === 'Locked Note' || n.title === 'Locked Credential')
    );
    if (legacyLocked.length === 0) return;

    let cancelled = false;
    void Promise.all(
      legacyLocked.map(async (n) => {
        try {
          const payload = await decryptNoteFromStorage(n, dek);
          if (payload.title && payload.title !== n.title) {
            void noteRepository.update(n.id, { title: payload.title });
          }
          return [n.id, payload.title] as const;
        } catch {
          return null;
        }
      })
    ).then((entries) => {
      if (cancelled) return;
      const next: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setDecryptedTitles(next);
    });
    return () => {
      cancelled = true;
    };
  }, [allNotes, dek]);

  const sectionTitle = useMemo(() => {
    if (activeSection === 'folder' && activeFolderId) {
      return folders.find((f) => f.id === activeFolderId)?.name ?? 'Folder';
    }
    if (activeSection === 'tag' && activeTag) {
      return `#${activeTag}`;
    }
    const labels: Record<string, string> = {
      all: 'All Notes',
      quick: 'Quick Notes',
      favorites: 'Favorites',
      pinned: 'Pinned Notes',
      recent: 'Recent Notes',
      daily: 'Daily Notes',
      archived: 'Archived',
      trash: 'Recently Deleted',
    };
    return labels[activeSection] ?? 'Notes';
  }, [activeSection, activeFolderId, activeTag, folders]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const base = allNotes.filter((note) => {
      if (activeSection === 'trash') {
        return note.deletedAt !== null;
      }
      if (note.deletedAt !== null) return false;
      if (activeSection === 'archived') return note.isArchived;
      if (note.isArchived) return false;
      if (activeSection === 'favorites') return note.isFavorite;
      if (activeSection === 'pinned') return note.isPinned;
      if (activeSection === 'quick') return note.folderId === null;
      if (activeSection === 'folder') return note.folderId === activeFolderId;
      if (activeSection === 'tag' && activeTag) return note.tags.includes(activeTag);
      return true;
    });

    const searched = q
      ? base.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
        )
      : base;

    return [...searched].sort((a, b) => {
      if (activeSection !== 'trash' && a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'createdAt') return b.createdAt - a.createdAt;
      return b.updatedAt - a.updatedAt;
    });
  }, [allNotes, activeSection, activeFolderId, activeTag, searchQuery, sortBy]);

  const handleCreateNote = async () => {
    const created = await noteRepository.create({
      title: 'Untitled Note',
      content: '',
      folderId: activeSection === 'folder' ? activeFolderId : null,
      tags: activeSection === 'tag' && activeTag ? [activeTag] : [],
    });
    setSelectedNoteId(created.id);
  };

  const createEncryptedCredentialNote = async (activeDek: CryptoKey) => {
    const created = await noteRepository.create({
      title: 'New Credential',
      content: '',
      folderId: activeSection === 'folder' ? activeFolderId : null,
      tags: ['credential'],
    });
    const encryptedPatch = await encryptNoteForStorage(
      { ...created, isCredential: true },
      activeDek,
      {
        title: 'New Credential',
        content: '',
        tags: ['credential'],
        credential: { serviceUrl: '', username: '', password: '', apiKey: '', notes: '' },
      }
    );
    await noteRepository.update(created.id, {
      ...encryptedPatch,
      isCredential: true,
    });
    setSelectedNoteId(created.id);
  };

  const handleNewCredentialClick = () => {
    const activeDek = useVaultStore.getState().dek;
    if (!activeDek) {
      setShowVaultGateForCred(true);
      return;
    }
    void createEncryptedCredentialNote(activeDek);
  };

  return (
    <section
      aria-label="Notes list"
      className="flex h-full w-full flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-panel)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-3">
        <div className="flex items-center gap-2">
          {onOpenSidebar && (
            <button
              type="button"
              aria-label="Open navigation"
              onClick={onOpenSidebar}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[var(--ui-radius-md)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          {isSidebarCollapsed && onExpandSidebar && (
            <button
              type="button"
              title="Open Sidebar"
              aria-label="Expand sidebar"
              onClick={onExpandSidebar}
              className="hidden rounded-[var(--ui-radius-md)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] md:inline-flex"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <div>
            <h1 className="text-base font-semibold text-[var(--text-primary)]">
              {sectionTitle}
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              {filteredNotes.length} {filteredNotes.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title={`Sort by: ${sortBy === 'updatedAt' ? 'Last Updated' : sortBy === 'createdAt' ? 'Created Date' : 'Title A-Z'}`}
            aria-label="Cycle sort order"
            onClick={() =>
              setSortBy((prev) =>
                prev === 'updatedAt' ? 'createdAt' : prev === 'createdAt' ? 'title' : 'updatedAt'
              )
            }
            className="rounded-[var(--ui-radius-md)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
          {onCollapseList && (
            <button
              type="button"
              title="Hide Notes List"
              aria-label="Collapse notes list"
              onClick={onCollapseList}
              className="hidden rounded-[var(--ui-radius-md)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] md:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
          {activeSection !== 'trash' && (
            <>
              <button
                type="button"
                title="New Encrypted Credential"
                aria-label="New encrypted credential"
                onClick={handleNewCredentialClick}
                className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <KeyRound className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="New Note (Ctrl/Cmd+N)"
                aria-label="New note"
                onClick={handleCreateNote}
                className="inline-flex items-center gap-1 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                <Plus className="h-4 w-4" />
                New
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            title="Search notes & #tags (Ctrl/Cmd+Shift+F)"
            placeholder="Search notes, #tags... (Ctrl/Cmd+Shift+F)"
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] py-1.5 pl-8 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-panel)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          />
        </div>
      </div>

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto px-2 pb-20 md:pb-4">
        {filteredNotes.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center px-4 text-center">
            <p className="text-sm font-medium text-[var(--text-secondary)]">
              {searchQuery.trim() ? 'No matching notes' : 'No notes yet'}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {activeSection === 'trash'
                ? 'Deleted notes will appear here.'
                : searchQuery.trim()
                  ? 'Try a different keyword or clear the search filter.'
                  : 'Create your first note in this view to get started.'}
            </p>
            {searchQuery.trim() ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-3 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              >
                Clear search
              </button>
            ) : (
              activeSection !== 'trash' && (
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Note
                </button>
              )
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredNotes.map((note) => {
              const isSelected = selectedNoteId === note.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  draggable={activeSection !== 'trash'}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-supernotes-note-id', note.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onClick={() => setSelectedNoteId(note.id)}
                  className={cn(
                    'w-full rounded-[var(--ui-radius-lg)] text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                    uiDensity === 'compact' ? 'p-2' : 'p-3',
                    isSelected
                      ? 'bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]/40'
                      : 'hover:bg-[var(--bg-hover)]'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      <HighlightText
                        text={decryptedTitles[note.id] || note.title || 'Untitled Note'}
                        query={searchQuery}
                      />
                    </h2>
                    <div className="flex shrink-0 items-center gap-1">
                      {note.isLocked && (
                        <Lock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      )}
                      {note.isPinned && (
                        <Pin className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                      )}
                      {note.isFavorite && (
                        <Star className="h-3.5 w-3.5 fill-[var(--accent-primary)] text-[var(--accent-primary)]" />
                      )}
                    </div>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {note.isLocked ? (
                      <span className="italic text-[var(--text-muted)]">
                        Encrypted (AES-256-GCM) — unlock vault to view
                      </span>
                    ) : (
                      <HighlightText text={getPreviewText(note.content)} query={searchQuery} />
                    )}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {formatRelativeDate(note.updatedAt)}
                    </span>
                    {note.tags.length > 0 && (
                      <div className="flex gap-1 overflow-hidden">
                        {note.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-[var(--bg-app)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {showVaultGateForCred && (
        <VaultGateModal
          onClose={() => setShowVaultGateForCred(false)}
          onUnlocked={() => {
            const activeDek = useVaultStore.getState().dek;
            if (activeDek) void createEncryptedCredentialNote(activeDek);
          }}
        />
      )}
    </section>
  );
}
