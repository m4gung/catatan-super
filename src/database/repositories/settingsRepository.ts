import { db } from '@/database/db';
import type { AppSettings } from '@/types/entities';

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  theme: 'system',
  uiTemplate: 'paper',
  accentColor: 'amber',
  customAccentHex: '#f59e0b',
  uiRadius: 'balanced',
  uiDensity: 'comfortable',
  fontSize: 15,
  editorFontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  editorWidth: 'medium',
  defaultEditorMode: 'split',
  autosaveDelayMs: 600,
  autoSortChecklist: false,
  defaultExportFormat: 'md',
  plantumlServerUrl: '',
  plantumlExternalConsent: false,
  liveMarkdownShortcuts: true,
  autoPairBrackets: true,
  enableSlashCommands: true,
  updatedAt: Date.now(),
};

export const settingsRepository = {
  async get(): Promise<AppSettings> {
    const existing = await db.appSettings.get('default');
    if (existing) return { ...DEFAULT_SETTINGS, ...existing };
    await db.appSettings.put(DEFAULT_SETTINGS);
    return DEFAULT_SETTINGS;
  },

  async update(patch: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings> {
    const current = await this.get();
    const next: AppSettings = {
      ...current,
      ...patch,
      id: 'default',
      updatedAt: Date.now(),
    };
    await db.appSettings.put(next);
    return next;
  },
};
