import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  FileText,
  FileUp,
  Folder as FolderIcon,
  FolderPlus,
  Hash,
  Image as ImageIcon,
  LayoutTemplate,
  Monitor,
  Moon,
  Network,
  PanelLeftClose,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
  Terminal,
  Trash2,
  WifiOff,
  Workflow,
  Zap,
} from 'lucide-react';
import { db } from '@/database/db';
import { folderRepository, noteRepository } from '@/database/repositories';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { openOrCreateDailyNote } from '@/services/knowledgeService';
import { useAppStore, type SidebarSection } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { cn } from '@/utils/cn';

interface NavItem {
  id: SidebarSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_ITEMS: NavItem[] = [
  { id: 'quick', label: 'Quick Notes', icon: Zap },
  { id: 'all', label: 'All Notes', icon: FileText },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'pinned', label: 'Pinned', icon: Pin },
  { id: 'recent', label: 'Recent', icon: Clock },
  { id: 'daily', label: 'Daily Notes', icon: Calendar },
];

const WORKSPACE_ITEMS: NavItem[] = [
  { id: 'tasks', label: 'Tasks Hub', icon: CheckSquare },
  { id: 'developer', label: 'Developer Workspace', icon: Terminal },
  { id: 'diagrams', label: 'Diagram Studio', icon: Workflow },
  { id: 'snippets', label: 'Code Snippets', icon: Code2 },
  { id: 'graph', label: 'Knowledge Graph', icon: Network },
  { id: 'images', label: 'Image Gallery', icon: ImageIcon },
];

export function Sidebar({
  onCloseMobile,
  onCollapseDesktop,
}: {
  onCloseMobile?: () => void;
  onCollapseDesktop?: () => void;
}) {
  const {
    activeSection,
    activeFolderId,
    activeTag,
    setActiveSection,
    setSelectedNoteId,
    setCommandPaletteOpen,
    setTemplatesOpen,
    setImportCenterOpen,
  } = useAppStore();
  const { settings, setTheme } = useSettingsStore();
  const isOnline = useOnlineStatus();
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingSubfolderParentId, setCreatingSubfolderParentId] = useState<string | null>(null);
  const [newSubfolderName, setNewSubfolderName] = useState('');
  const [collapsedFolders, setCollapsedFolders] = useState<Record<string, boolean>>({});
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingFolderName, setEditingFolderName] = useState('');
  const [dragOverTargetId, setDragOverTargetId] = useState<string | null>(null);
  const [studiosCollapsed, setStudiosCollapsed] = useState(false);
  const [tagsCollapsed, setTagsCollapsed] = useState(false);

  const folders = useLiveQuery(() => db.folders.orderBy('sortOrder').toArray(), []) ?? [];
  const notes = useLiveQuery(() => db.notes.toArray(), []) ?? [];

  const activeNotes = notes.filter((n) => n.deletedAt === null && !n.isArchived);
  const trashedCount = notes.filter((n) => n.deletedAt !== null).length;

  const uniqueTags = Array.from(
    new Set(activeNotes.flatMap((n) => n.tags))
  ).sort((a, b) => a.localeCompare(b));

  const handleSelect = (
    section: SidebarSection,
    opts?: { folderId?: string | null; tag?: string | null }
  ) => {
    if (section === 'daily') {
      void openOrCreateDailyNote().then((dailyNote) => {
        setActiveSection('all');
        setSelectedNoteId(dailyNote.id);
        onCloseMobile?.();
      });
      return;
    }
    setActiveSection(section, opts);
    onCloseMobile?.();
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) {
      setIsCreatingFolder(false);
      return;
    }
    const created = await folderRepository.create(newFolderName, null);
    setNewFolderName('');
    setIsCreatingFolder(false);
    handleSelect('folder', { folderId: created.id });
  };

  const handleCreateSubfolder = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!newSubfolderName.trim()) {
      setCreatingSubfolderParentId(null);
      return;
    }
    const created = await folderRepository.create(newSubfolderName, parentId);
    setNewSubfolderName('');
    setCreatingSubfolderParentId(null);
    setCollapsedFolders((prev) => ({ ...prev, [parentId]: false }));
    handleSelect('folder', { folderId: created.id });
  };

  const handleDropOnTarget = async (
    e: React.DragEvent,
    targetFolderId: string | null,
    isRootHeader = false
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverTargetId(null);

    const draggedNoteId = e.dataTransfer.getData('application/x-supernotes-note-id');
    if (draggedNoteId && !isRootHeader) {
      await noteRepository.update(draggedNoteId, { folderId: targetFolderId });
      return;
    }

    const draggedFolderId = e.dataTransfer.getData('application/x-supernotes-folder-id');
    if (draggedFolderId && draggedFolderId !== targetFolderId) {
      try {
        await folderRepository.move(draggedFolderId, targetFolderId);
        if (targetFolderId) {
          setCollapsedFolders((prev) => ({ ...prev, [targetFolderId]: false }));
        }
      } catch {
        // ignore invalid cyclic drop
      }
    }
  };

  const renderFolderTree = (parentId: string | null, depth = 0): React.ReactNode => {
    const children = folders.filter((f) => (f.parentId ?? null) === parentId);
    if (children.length === 0) return null;

    return children.map((folder) => {
      const hasChildren = folders.some((f) => f.parentId === folder.id);
      const isCollapsed = Boolean(collapsedFolders[folder.id]);
      const isActive = activeSection === 'folder' && activeFolderId === folder.id;
      const count = activeNotes.filter((n) => n.folderId === folder.id).length;

      return (
        <div key={folder.id}>
          {editingFolderId === folder.id ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (editingFolderName.trim()) {
                  await folderRepository.rename(folder.id, editingFolderName);
                }
                setEditingFolderId(null);
              }}
              style={{ paddingLeft: `${depth * 14 + 4}px` }}
              className="py-0.5 pr-1"
            >
              <input
                type="text"
                autoFocus
                value={editingFolderName}
                onChange={(e) => setEditingFolderName(e.target.value)}
                onBlur={() => setEditingFolderId(null)}
                className="w-full rounded-md border border-amber-400 bg-white px-2 py-1 text-xs text-stone-900 outline-none dark:bg-stone-800 dark:text-stone-100"
              />
            </form>
          ) : (
            <div
              draggable
              onDragStart={(e) => {
                e.stopPropagation();
                e.dataTransfer.setData('application/x-supernotes-folder-id', folder.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDragOverTargetId(folder.id);
              }}
              onDragLeave={() => setDragOverTargetId(null)}
              onDrop={(e) => void handleDropOnTarget(e, folder.id)}
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
              className={cn(
                'group flex w-full items-center justify-between rounded-lg py-1.5 pr-2 text-sm transition-colors',
                dragOverTargetId === folder.id && 'ring-2 ring-amber-400 bg-amber-500/10',
                isActive
                  ? 'bg-amber-500/15 font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                  : 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800/70'
              )}
            >
              <div className="flex flex-1 items-center gap-1.5 truncate">
                {hasChildren ? (
                  <button
                    type="button"
                    aria-label={isCollapsed ? `Expand ${folder.name}` : `Collapse ${folder.name}`}
                    onClick={() =>
                      setCollapsedFolders((prev) => ({
                        ...prev,
                        [folder.id]: !prev[folder.id],
                      }))
                    }
                    className="rounded p-0.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                ) : (
                  <span className="w-4 shrink-0" />
                )}
                <button
                  type="button"
                  onClick={() => handleSelect('folder', { folderId: folder.id })}
                  className="flex flex-1 items-center gap-2 truncate text-left"
                >
                  <FolderIcon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-amber-500' : 'text-stone-400 dark:text-stone-500'
                    )}
                  />
                  <span className="truncate">{folder.name}</span>
                </button>
              </div>

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  title="New subfolder"
                  aria-label={`New subfolder in ${folder.name}`}
                  onClick={() => {
                    setCreatingSubfolderParentId(folder.id);
                    setNewSubfolderName('');
                  }}
                  className="hidden rounded p-0.5 text-stone-400 hover:text-amber-600 group-hover:inline-flex"
                >
                  <FolderPlus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Rename ${folder.name}`}
                  onClick={() => {
                    setEditingFolderId(folder.id);
                    setEditingFolderName(folder.name);
                  }}
                  className="hidden rounded p-0.5 text-stone-400 hover:text-stone-700 group-hover:inline-flex dark:hover:text-stone-200"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${folder.name}`}
                  onClick={() => void folderRepository.delete(folder.id)}
                  className="hidden rounded p-0.5 text-stone-400 hover:text-red-500 group-hover:inline-flex"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
                <span className="text-xs text-stone-400 group-hover:hidden dark:text-stone-500">
                  {count}
                </span>
              </div>
            </div>
          )}

          {creatingSubfolderParentId === folder.id && (
            <form
              onSubmit={(e) => void handleCreateSubfolder(e, folder.id)}
              style={{ paddingLeft: `${(depth + 1) * 14 + 12}px` }}
              className="my-1 pr-1"
            >
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={newSubfolderName}
                  onChange={(e) => setNewSubfolderName(e.target.value)}
                  onBlur={() => {
                    if (!newSubfolderName.trim()) setCreatingSubfolderParentId(null);
                  }}
                  placeholder="Subfolder name..."
                  className="w-full rounded-md border border-amber-400 bg-white px-2 py-1 text-xs text-stone-900 outline-none dark:bg-stone-800 dark:text-stone-100"
                />
                <button
                  type="submit"
                  aria-label="Create subfolder"
                  className="rounded-md bg-amber-500 p-1 text-white hover:bg-amber-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {!isCollapsed && renderFolderTree(folder.id, depth + 1)}
        </div>
      );
    });
  };

  const cycleTheme = () => {
    const order = ['light', 'dark', 'system'] as const;
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    void setTheme(next);
  };

  const ThemeIcon =
    settings.theme === 'dark' ? Moon : settings.theme === 'light' ? Sun : Monitor;

  return (
    <aside className="flex h-full w-64 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] md:w-full">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 192 192"
            fill="none"
            aria-hidden="true"
            className="h-7 w-7 shrink-0"
          >
            <rect width="192" height="192" rx="42" fill="var(--accent-primary)" />
            <rect x="38" y="32" width="116" height="128" rx="16" fill="var(--bg-panel)" />
            <path
              d="M38 48C38 39.1634 45.1634 32 54 32H138C146.837 32 154 39.1634 154 48V64H38V48Z"
              fill="var(--bg-sidebar)"
            />
            <rect x="56" y="84" width="80" height="10" rx="5" fill="var(--border-subtle)" />
            <rect x="56" y="106" width="64" height="10" rx="5" fill="var(--border-subtle)" />
            <rect x="56" y="128" width="48" height="10" rx="5" fill="var(--accent-primary)" />
          </svg>
          <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            SuperNotes
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title="Command Palette (Cmd/Ctrl+K)"
            aria-label="Open command palette"
            onClick={() => setCommandPaletteOpen(true)}
            className="rounded-[var(--ui-radius-md)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
          >
            <Search className="h-4 w-4" />
          </button>
          {onCollapseDesktop && (
            <button
              type="button"
              title="Close Sidebar"
              aria-label="Collapse sidebar"
              onClick={onCollapseDesktop}
              className="hidden rounded-[var(--ui-radius-md)] p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] md:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
          {!isOnline && (
            <span
              title="Offline mode — all changes saved locally"
              className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
            >
              <WifiOff className="h-3 w-3" />
              Offline
            </span>
          )}
        </div>
      </div>

      {/* Scrollable Navigation */}
      <nav aria-label="Primary" className="flex-1 space-y-5 overflow-y-auto px-2.5 py-2">
        <div className="space-y-0.5">
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                onDragOver={
                  item.id === 'quick'
                    ? (e) => {
                        e.preventDefault();
                        setDragOverTargetId('quick');
                      }
                    : undefined
                }
                onDragLeave={item.id === 'quick' ? () => setDragOverTargetId(null) : undefined}
                onDrop={
                  item.id === 'quick'
                    ? (e) => void handleDropOnTarget(e, null)
                    : undefined
                }
                className={cn(
                  'flex w-full items-center justify-between rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                  item.id === 'quick' && dragOverTargetId === 'quick' && 'ring-2 ring-[var(--accent-primary)] bg-[var(--accent-soft)]',
                  isActive
                    ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                    )}
                  />
                  {item.label}
                </span>
                {item.id === 'all' && (
                  <span className="text-xs text-stone-400 dark:text-stone-500">
                    {activeNotes.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Folders */}
        <div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverTargetId('root-folders');
            }}
            onDragLeave={() => setDragOverTargetId(null)}
            onDrop={(e) => void handleDropOnTarget(e, null, true)}
            className={cn(
              'mb-1 flex items-center justify-between rounded px-2.5 py-0.5',
              dragOverTargetId === 'root-folders' && 'ring-1 ring-amber-400 bg-amber-500/10'
            )}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">
              Folders
            </span>
            <button
              type="button"
              aria-label="New folder"
              onClick={() => setIsCreatingFolder((v) => !v)}
              className="rounded p-0.5 text-stone-400 hover:bg-stone-200 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>

          {isCreatingFolder && (
            <form onSubmit={handleCreateFolder} className="mb-1.5 px-1">
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Folder name..."
                  className="w-full rounded-md border border-amber-400 bg-white px-2 py-1 text-xs text-stone-900 outline-none dark:bg-stone-800 dark:text-stone-100"
                />
                <button
                  type="submit"
                  aria-label="Create folder"
                  className="rounded-md bg-amber-500 p-1 text-white hover:bg-amber-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          <div className="space-y-0.5">
            {renderFolderTree(null, 0)}
          </div>
        </div>

        {/* Tags */}
        {uniqueTags.length > 0 && (
          <div>
            <button
              type="button"
              aria-expanded={!tagsCollapsed}
              onClick={() => setTagsCollapsed((c) => !c)}
              className="mb-1 flex w-full items-center justify-between px-2.5 text-left"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Tags
              </span>
              {tagsCollapsed ? (
                <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              )}
            </button>
            {!tagsCollapsed && (
              <div className="flex flex-wrap gap-1 px-2">
                {uniqueTags.map((tag) => {
                  const isActive = activeSection === 'tag' && activeTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleSelect('tag', { tag })}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs transition-colors',
                        isActive
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                          : 'bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      )}
                    >
                      <Hash className="h-3 w-3" />
                      {tag}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Developer Studios */}
        <div>
          <button
            type="button"
            aria-expanded={!studiosCollapsed}
            onClick={() => setStudiosCollapsed((c) => !c)}
            className="mb-1 flex w-full items-center justify-between px-2.5 text-left"
          >
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Studios
            </span>
            {studiosCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            )}
          </button>
          {!studiosCollapsed && (
          <div className="space-y-0.5">
            {WORKSPACE_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={
                    item.id === 'diagrams'
                      ? 'Diagram Studio (Ctrl/Cmd+Shift+D)'
                      : undefined
                  }
                  onClick={() => handleSelect(item.id)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                    isActive
                      ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                    )}
                  />
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setTemplatesOpen(true);
                onCloseMobile?.();
              }}
              className="flex w-full items-center gap-2.5 rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <LayoutTemplate className="h-4 w-4 text-[var(--text-muted)]" />
              Template Center
            </button>
            <button
              type="button"
              title="Import Center (Ctrl/Cmd+Shift+I)"
              onClick={() => {
                setImportCenterOpen(true);
                onCloseMobile?.();
              }}
              className="flex w-full items-center gap-2.5 rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <FileUp className="h-4 w-4 text-[var(--text-muted)]" />
              Import Center
            </button>
          </div>
          )}
        </div>
      </nav>

      {/* Footer: Archived, Trash, Settings, Theme */}
      <div className="border-t border-[var(--border-subtle)] p-2.5 pb-16 md:pb-2.5">
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => handleSelect('archived')}
            className={cn(
              'flex w-full items-center justify-between rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm transition-colors',
              activeSection === 'archived'
                ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            )}
          >
            <span className="flex items-center gap-2.5">
              <Archive className="h-4 w-4" />
              Archived
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleSelect('trash')}
            className={cn(
              'flex w-full items-center justify-between rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm transition-colors',
              activeSection === 'trash'
                ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
            )}
          >
            <span className="flex items-center gap-2.5">
              <Trash2 className="h-4 w-4" />
              Trash
            </span>
            {trashedCount > 0 && (
              <span className="text-xs text-[var(--text-muted)]">{trashedCount}</span>
            )}
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className={cn(
                'flex flex-1 items-center gap-2.5 rounded-[var(--ui-radius-md)] px-2.5 py-1.5 text-sm transition-colors',
                activeSection === 'settings'
                  ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              )}
            >
              <Settings className="h-4 w-4" />
              Settings
            </button>
            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${settings.theme}`}
              aria-label={`Cycle theme (current: ${settings.theme})`}
              className="rounded-[var(--ui-radius-md)] p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <ThemeIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
