import { create } from 'zustand';
import { DEFAULT_SETTINGS, settingsRepository } from '@/database/repositories/settingsRepository';
import type { AppSettings, ThemeMode } from '@/types/entities';

interface SettingsState {
  settings: AppSettings;
  isLoaded: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (patch: Partial<Omit<AppSettings, 'id'>>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: DEFAULT_SETTINGS,
  isLoaded: false,

  loadSettings: async () => {
    const settings = await settingsRepository.get();
    set({ settings, isLoaded: true });
  },

  updateSettings: async (patch) => {
    const next = await settingsRepository.update(patch);
    set({ settings: next });
  },

  setTheme: async (theme) => {
    const next = await settingsRepository.update({ theme });
    set({ settings: next });
  },
}));
