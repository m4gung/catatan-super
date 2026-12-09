import { lazy, Suspense, useEffect, useState } from 'react';
import { Code2, FileText, Settings, Terminal, Workflow } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/utils/cn';
import { NoteEditorPanel } from './NoteEditorPanel';
import { NotesListPanel } from './NotesListPanel';
import { Sidebar } from './Sidebar';
import { CommandPalette } from '@/components/common/CommandPalette';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useFirebaseAutoBackup } from '@/hooks/useFirebaseAutoBackup';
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
  useKeyboardShortcuts();
  useFirebaseAutoBackup();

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
      <div className="no-print hidden md:block">
        <Sidebar />
      </div>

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
      {!isStandaloneStudio && (
        <div
          className={cn(
            'no-print h-full w-full md:block md:w-auto',
            mobilePane === 'list' ? 'block' : 'hidden'
          )}
        >
          <NotesListPanel onOpenSidebar={() => setMobileDrawerOpen(true)} />
        </div>
      )}

      {/* Main Content / Editor */}
      <div
        className={cn(
          'print-ancestor flex h-full flex-1 flex-col overflow-hidden md:flex',
          isStandaloneStudio || mobilePane === 'editor' ? 'flex' : 'hidden'
        )}
      >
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
