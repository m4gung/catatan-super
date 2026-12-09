import { useEffect, useState } from 'react';
import { AppShell } from '@/app/layouts/AppShell';
import { PwaUpdatePrompt } from '@/components/common/PwaUpdatePrompt';
import { seedInitialData } from '@/database/seed';
import { noteRepository } from '@/database/repositories';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

export function App() {
  const [ready, setReady] = useState(false);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const setSelectedNoteId = useAppStore((s) => s.setSelectedNoteId);

  useTheme();

  useEffect(() => {
    let active = true;
    async function init() {
      await seedInitialData();
      await loadSettings();
      const notes = await noteRepository.getAllActive();
      if (active && notes.length > 0) {
        setSelectedNoteId(notes[0].id);
      }
      if (active) setReady(true);
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadSettings, setSelectedNoteId]);

  if (!ready) {
    return (
      <div className="flex h-dvh items-center justify-center bg-stone-50 text-sm text-stone-500 dark:bg-stone-950 dark:text-stone-400">
        Loading SuperNotes...
      </div>
    );
  }

  return (
    <>
      <AppShell />
      <PwaUpdatePrompt />
    </>
  );
}

export default App;
