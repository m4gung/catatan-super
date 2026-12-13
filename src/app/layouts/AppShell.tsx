import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Code2, FileText, PanelLeftClose, PanelLeftOpen, Settings, Terminal, Workflow } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/utils/cn';
import { NoteEditorPanel } from './NoteEditorPanel';
import { NotesListPanel } from './NotesListPanel';
import { Sidebar } from './Sidebar';
import { CommandPalette } from '@/components/common/CommandPalette';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useFirebaseAutoBackup } from '@/hooks/useFirebaseAutoBackup';
import { useVaultAutoLock } from '@/hooks/useVaultAutoLock';
import { TemplateCenterModal } from '@/features/templates/TemplateCenterModal';
import { ImportCenterModal } from '@/features/import-center/ImportCenterModal';

const DeveloperWorkspaceView = lazy(() =>
  import('@/features/developer-workspace/DeveloperWorkspaceView').then((m) => ({
    default: m.DeveloperWorkspaceView,
  }))
);
const DiagramStudioView = lazy(() =>
  import('@/features/diagrams/DiagramStudioView').then((m) => ({
    default: m.DiagramStudioView,
  }))
);
const KnowledgeGraphView = lazy(() =>
  import('@/features/knowledge-graph/KnowledgeGraphView').then((m) => ({
    default: m.KnowledgeGraphView,
  }))
);
const SettingsView = lazy(() =>
  import('@/features/settings/SettingsView').then((m) => ({
    default: m.SettingsView,
  }))
);
const SnippetsView = lazy(() =>
  import('@/features/snippets/SnippetsView').then((m) => ({
    default: m.SnippetsView,
  }))
);
const ImageGalleryView = lazy(() =>
  import('@/features/attachments/ImageGalleryView').then((m) => ({
    default: m.ImageGalleryView,
  }))
);
const TasksView = lazy(() =>
  import('@/features/tasks/TasksView').then((m) => ({
    default: m.TasksView,
  }))
);

function readStoredNumber(key: string, fallback: number, min: number, max: number): number {
  if (typeof localStorage === 'undefined') return fallback;
  const raw = Number(localStorage.getItem(key));
  if (!Number.isFinite(raw) || raw < min || raw > max) return fallback;
  return raw;
}

function readStoredBool(key: string, fallback: boolean): boolean {
  if (typeof localStorage === 'undefined') return fallback;
  const raw = localStorage.getItem(key);
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return fallback;
}

export function AppShell() {
  const {
    activeSection,
    mobilePane,
    isTemplatesOpen,
    isImportCenterOpen,
    setActiveSection,
    setTemplatesOpen,
    setImportCenterOpen,
  } = useAppStore();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(() =>
    readStoredNumber('supernotes.sidebarWidth', 256, 180, 440)
  );
  const [notesListWidth, setNotesListWidth] = useState(() =>
    readStoredNumber('supernotes.notesListWidth', 320, 220, 540)
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() =>
    readStoredBool('supernotes.sidebarCollapsed', false)
  );
  const [isNotesListCollapsed, setIsNotesListCollapsed] = useState(() =>
    readStoredBool('supernotes.notesListCollapsed', false)
  );
  const draggingPaneRef = useRef<'sidebar' | 'list' | null>(null);
  const dragStartXRef = useRef(0);
  const dragStartWidthRef = useRef(0);

  useKeyboardShortcuts();
  useFirebaseAutoBackup();
  useVaultAutoLock();

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('supernotes.sidebarWidth', String(sidebarWidth));
  }, [sidebarWidth]);

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('supernotes.notesListWidth', String(notesListWidth));
  }, [notesListWidth]);

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('supernotes.sidebarCollapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  useEffect(() => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('supernotes.notesListCollapsed', String(isNotesListCollapsed));
  }, [isNotesListCollapsed]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const pane = draggingPaneRef.current;
      if (!pane) return;
      const delta = e.clientX - dragStartXRef.current;
      if (pane === 'sidebar') {
        setSidebarWidth(Math.min(440, Math.max(180, dragStartWidthRef.current + delta)));
      } else if (pane === 'list') {
        setNotesListWidth(Math.min(540, Math.max(220, dragStartWidthRef.current + delta)));
      }
    };
    const handleMouseUp = () => {
      if (!draggingPaneRef.current) return;
      draggingPaneRef.current = null;
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const startResize = (pane: 'sidebar' | 'list', e: React.MouseEvent) => {
    e.preventDefault();
    draggingPaneRef.current = pane;
    dragStartXRef.current = e.clientX;
    dragStartWidthRef.current = pane === 'sidebar' ? sidebarWidth : notesListWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
  };

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen]);

  const isStandaloneStudio =
    activeSection === 'settings' ||
    activeSection === 'tasks' ||
    activeSection === 'diagrams' ||
    activeSection === 'developer' ||
    activeSection === 'snippets' ||
    activeSection === 'graph' ||
    activeSection === 'images';

  const renderMainPane = () => {
    if (activeSection === 'settings') return <SettingsView />;
    if (activeSection === 'tasks') return <TasksView />;
    if (activeSection === 'diagrams') return <DiagramStudioView />;
    if (activeSection === 'developer') return <DeveloperWorkspaceView />;
    if (activeSection === 'snippets') return <SnippetsView />;
    if (activeSection === 'graph') return <KnowledgeGraphView />;
    if (activeSection === 'images') return <ImageGalleryView />;
    return <NoteEditorPanel />;
  };

  const studioFallback = (
    <div className="flex flex-1 items-center justify-center text-xs text-stone-400">
      Loading studio...
    </div>
  );

  return (
    <div className="print-ancestor flex h-dvh w-screen overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Left Sidebar */}
      {!isSidebarCollapsed && (
        <div
          style={{ width: `${sidebarWidth}px` }}
          className="no-print relative hidden h-full shrink-0 md:flex"
        >
          <Sidebar onCollapseDesktop={() => setIsSidebarCollapsed(true)} />
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            title="Drag to resize sidebar (double-click to reset)"
            onMouseDown={(e) => startResize('sidebar', e)}
            onDoubleClick={() => setSidebarWidth(256)}
            className="absolute right-0 top-0 z-20 h-full w-1.5 cursor-col-resize bg-transparent transition-colors hover:bg-[var(--accent-primary)]/40"
          />
        </div>
      )}

      {/* Mobile Drawer Sidebar */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-50 h-full">
            <Sidebar onCloseMobile={() => setMobileDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* Middle Notes List (hidden on standalone studios or when mobile is in editor view) */}
      {!isStandaloneStudio && !isNotesListCollapsed && (
        <div
          style={{ width: `${notesListWidth}px` }}
          className={cn(
            'no-print relative h-full w-full shrink-0 md:block',
            mobilePane === 'list' ? 'block !w-full md:!w-auto' : 'hidden'
          )}
        >
          <NotesListPanel
            onOpenSidebar={() => setMobileDrawerOpen(true)}
            isSidebarCollapsed={isSidebarCollapsed}
            onExpandSidebar={() => setIsSidebarCollapsed(false)}
            onCollapseList={() => setIsNotesListCollapsed(true)}
          />
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize notes list"
            title="Drag to resize notes list (double-click to reset)"
            onMouseDown={(e) => startResize('list', e)}
            onDoubleClick={() => setNotesListWidth(320)}
            className="absolute right-0 top-0 z-20 hidden h-full w-1.5 cursor-col-resize bg-transparent transition-colors hover:bg-[var(--accent-primary)]/40 md:block"
          />
        </div>
      )}

      {/* Main Content / Editor */}
      <div
        className={cn(
          'print-ancestor relative flex h-full flex-1 flex-col overflow-hidden md:flex',
          isStandaloneStudio || mobilePane === 'editor' ? 'flex' : 'hidden'
        )}
      >
        {(isSidebarCollapsed || isNotesListCollapsed) && (
          <div className="no-print hidden items-center gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-1.5 text-xs md:flex">
            {isSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(false)}
                title="Show Sidebar"
                className="inline-flex items-center gap-1 rounded-[var(--ui-radius-md)] px-2 py-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <PanelLeftOpen className="h-3.5 w-3.5" />
                <span>Sidebar</span>
              </button>
            )}
            {!isStandaloneStudio && isNotesListCollapsed && (
              <button
                type="button"
                onClick={() => setIsNotesListCollapsed(false)}
                title="Show Notes List"
                className="inline-flex items-center gap-1 rounded-[var(--ui-radius-md)] px-2 py-1 text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <PanelLeftClose className="h-3.5 w-3.5 rotate-180" />
                <span>Notes List</span>
              </button>
            )}
          </div>
        )}
        <Suspense fallback={studioFallback}>{renderMainPane()}</Suspense>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
        className="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 py-1 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveSection('all')}
          className={cn(
            'flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium',
            activeSection === 'all' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          <FileText className="h-4 w-4" />
          Notes
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('developer')}
          className={cn(
            'flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium',
            activeSection === 'developer' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          <Terminal className="h-4 w-4" />
          Dev
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('diagrams')}
          className={cn(
            'flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium',
            activeSection === 'diagrams' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          <Workflow className="h-4 w-4" />
          Diagrams
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('snippets')}
          className={cn(
            'flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium',
            activeSection === 'snippets' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          <Code2 className="h-4 w-4" />
          Snippets
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('settings')}
          className={cn(
            'flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-3 py-1 text-[10px] font-medium',
            activeSection === 'settings' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
          )}
        >
          <Settings className="h-4 w-4" />
          Settings
        </button>
      </nav>

      <CommandPalette />
      {isTemplatesOpen && <TemplateCenterModal onClose={() => setTemplatesOpen(false)} />}
      {isImportCenterOpen && <ImportCenterModal onClose={() => setImportCenterOpen(false)} />}
    </div>
  );
}
