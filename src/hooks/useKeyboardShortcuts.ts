import { useEffect } from 'react';
import { noteRepository } from '@/database/repositories';
import { useAppStore } from '@/stores/useAppStore';

export function useKeyboardShortcuts(): void {
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setImportCenterOpen,
    setActiveSection,
    setSelectedNoteId,
  } = useAppStore();

  useEffect(() => {
    const onKeyDown = async (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if ((key === 'k' && !e.shiftKey) || (key === 'p' && !e.shiftKey)) {
        e.preventDefault();
        setCommandPaletteOpen(!isCommandPaletteOpen);
        return;
      }

      if (key === 'n' && !e.shiftKey) {
        e.preventDefault();
        const created = await noteRepository.create({ title: 'Untitled Note' });
        setActiveSection('all');
        setSelectedNoteId(created.id);
        return;
      }

      if (key === 'd' && e.shiftKey) {
        e.preventDefault();
        setActiveSection('diagrams');
        return;
      }

      if (key === 'i' && e.shiftKey) {
        e.preventDefault();
        setImportCenterOpen(true);
        return;
      }

      if (key === 'f' && e.shiftKey) {
        e.preventDefault();
        const searchInput = document.querySelector<HTMLInputElement>('input[type="search"]');
        searchInput?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setImportCenterOpen,
    setActiveSection,
    setSelectedNoteId,
  ]);
}
