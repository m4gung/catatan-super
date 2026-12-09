import { create } from 'zustand';

export type SidebarSection =
  | 'all'
  | 'quick'
  | 'favorites'
  | 'pinned'
  | 'recent'
  | 'daily'
  | 'tasks'
  | 'archived'
  | 'folder'
  | 'tag'
  | 'developer'
  | 'diagrams'
  | 'snippets'
  | 'graph'
  | 'images'
  | 'trash'
  | 'settings';

export type MobilePane = 'sidebar' | 'list' | 'editor';

interface AppState {
  activeSection: SidebarSection;
  activeFolderId: string | null;
  activeTag: string | null;
  selectedNoteId: string | null;
  searchQuery: string;
  isSidebarOpen: boolean;
  isCommandPaletteOpen: boolean;
  isTemplatesOpen: boolean;
  isImportCenterOpen: boolean;
  mobilePane: MobilePane;
  setActiveSection: (section: SidebarSection, opts?: { folderId?: string | null; tag?: string | null }) => void;
  setSelectedNoteId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setTemplatesOpen: (open: boolean) => void;
  setImportCenterOpen: (open: boolean) => void;
  setMobilePane: (pane: MobilePane) => void;
}

export const useAppStore = create<AppState>((set) => ({
  activeSection: 'all',
  activeFolderId: null,
  activeTag: null,
  selectedNoteId: null,
  searchQuery: '',
  isSidebarOpen: true,
  isCommandPaletteOpen: false,
  isTemplatesOpen: false,
  isImportCenterOpen: false,
  mobilePane: 'list',

  setActiveSection: (section, opts) =>
    set({
      activeSection: section,
      activeFolderId: opts?.folderId ?? null,
      activeTag: opts?.tag ?? null,
      mobilePane:
        section === 'settings' ||
        section === 'diagrams' ||
        section === 'developer' ||
        section === 'snippets' ||
        section === 'graph' ||
        section === 'images'
          ? 'editor'
          : 'list',
    }),

  setSelectedNoteId: (id) =>
    set((state) => ({
      selectedNoteId: id,
      mobilePane: id ? 'editor' : state.mobilePane,
    })),

  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
  setCommandPaletteOpen: (isCommandPaletteOpen) => set({ isCommandPaletteOpen }),
  setTemplatesOpen: (isTemplatesOpen) => set({ isTemplatesOpen }),
  setImportCenterOpen: (isImportCenterOpen) => set({ isImportCenterOpen }),
  setMobilePane: (mobilePane) => set({ mobilePane }),
}));
