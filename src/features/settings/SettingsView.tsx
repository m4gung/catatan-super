import { useEffect, useRef, useState } from 'react';
import { Check, Download, FolderArchive, HardDrive, Monitor, Moon, RotateCcw, Sun, Upload } from 'lucide-react';
import { ACCENT_PRESETS, UI_DENSITIES, UI_RADII, UI_TEMPLATES } from '@/constants/uiThemes';
import {
  downloadFullBackupJson,
  downloadMarkdownFolderZip,
  restoreFullBackupJson,
  restoreMarkdownFolderZip,
  type RestoreMode,
} from '@/services/backupService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { AiSettingsSection } from '@/features/ai/AiSettingsSection';
import { SecuritySettingsSection } from '@/features/security/SecuritySettingsSection';
import { CloudBackupSection } from '@/features/settings/CloudBackupSection';
import { cn } from '@/utils/cn';
import type { ThemeMode } from '@/types/entities';

export function SettingsView() {
  const { settings, updateSettings, setTheme } = useSettingsStore();
  const [storageInfo, setStorageInfo] = useState<{ usageMB: string; quotaMB: string } | null>(null);
  const [restoreMode, setRestoreMode] = useState<RestoreMode>('merge-skip');
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const mdZipInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage.estimate().then(({ usage = 0, quota = 0 }) => {
        setStorageInfo({
          usageMB: (usage / (1024 * 1024)).toFixed(2),
          quotaMB: (quota / (1024 * 1024)).toFixed(0),
        });
      });
    }
  }, []);

  const themes: { id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  const isDarkPreview =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const handleResetAppearance = () => {
    void updateSettings({
      theme: 'system',
      uiTemplate: 'paper',
      accentColor: 'amber',
      customAccentHex: '#f59e0b',
      uiRadius: 'balanced',
      uiDensity: 'comfortable',
    });
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[var(--bg-app)] p-6 pb-20 md:p-10 md:pb-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Customize your workspace theme, color template, editor behavior, and local-first privacy.
          </p>
        </div>

        {/* Appearance & UI Template Customizer */}
        <section
          aria-labelledby="appearance-heading"
          className="space-y-5 rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="appearance-heading" className="text-sm font-semibold text-[var(--text-primary)]">
                Appearance &amp; UI Template
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Choose a surface palette, accent color, corner style, and density.
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetAppearance}
              className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          {/* Color Mode */}
          <div>
            <span className="text-xs font-medium text-[var(--text-secondary)]">Color Mode</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {themes.map((t) => {
                const Icon = t.icon;
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void setTheme(t.id)}
                    className={cn(
                      'flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--ui-radius-md)] border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* UI Design Templates */}
          <div>
            <span className="text-xs font-medium text-[var(--text-secondary)]">UI Template</span>
            <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {UI_TEMPLATES.map((tpl) => {
                const active = (settings.uiTemplate ?? 'paper') === tpl.id;
                const swatch = isDarkPreview ? tpl.dark : tpl.light;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void updateSettings({ uiTemplate: tpl.id })}
                    className={cn(
                      'flex flex-col gap-2 rounded-[var(--ui-radius-md)] border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    {/* Mini 3-pane surface preview */}
                    <div
                      className="flex h-12 w-full overflow-hidden rounded border"
                      style={{ backgroundColor: swatch.bgApp, borderColor: swatch.border }}
                    >
                      <div
                        className="w-1/4 border-r p-1.5"
                        style={{ backgroundColor: swatch.bgSidebar, borderColor: swatch.border }}
                      >
                        <div className="h-1.5 w-3/4 rounded-sm opacity-40" style={{ backgroundColor: swatch.border }} />
                        <div
                          className="mt-1.5 h-1.5 w-full rounded-sm"
                          style={{ backgroundColor: 'var(--accent-primary)' }}
                        />
                      </div>
                      <div
                        className="w-1/3 border-r p-1.5"
                        style={{ backgroundColor: swatch.bgPanel, borderColor: swatch.border }}
                      >
                        <div className="h-1.5 w-4/5 rounded-sm bg-current opacity-20" />
                        <div className="mt-1.5 h-1.5 w-2/3 rounded-sm bg-current opacity-10" />
                      </div>
                      <div className="flex-1 p-1.5" style={{ backgroundColor: swatch.bgPanel }}>
                        <div className="h-1.5 w-1/2 rounded-sm bg-current opacity-20" />
                        <div className="mt-1.5 h-1.5 w-5/6 rounded-sm bg-current opacity-10" />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {tpl.name}
                      </span>
                      {active && <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" />}
                    </div>
                    <span className="text-[11px] leading-snug text-[var(--text-muted)]">
                      {tpl.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color */}
          <div>
            <span className="text-xs font-medium text-[var(--text-secondary)]">Accent Color</span>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {ACCENT_PRESETS.map((preset) => {
                const active = (settings.accentColor ?? 'amber') === preset.id;
                const hex = isDarkPreview ? preset.darkHex : preset.lightHex;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void updateSettings({ accentColor: preset.id })}
                    className={cn(
                      'inline-flex min-h-[40px] items-center gap-2 rounded-[var(--ui-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                      active
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    )}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                    {preset.label}
                  </button>
                );
              })}

              {/* Custom Hex Color Picker */}
              <label
                className={cn(
                  'inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[var(--ui-radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors focus-within:outline-2 focus-within:outline-[var(--accent-primary)]',
                  settings.accentColor === 'custom'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                )}
              >
                <input
                  type="color"
                  aria-label="Custom accent color"
                  value={settings.customAccentHex ?? '#f59e0b'}
                  onChange={(e) =>
                    void updateSettings({
                      accentColor: 'custom',
                      customAccentHex: e.target.value,
                    })
                  }
                  className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span>Custom ({settings.customAccentHex ?? '#f59e0b'})</span>
              </label>
            </div>
          </div>

          {/* Corner Style & Layout Density */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="text-xs font-medium text-[var(--text-secondary)]">Corner Style</span>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {UI_RADII.map((r) => {
                  const active = (settings.uiRadius ?? 'balanced') === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => void updateSettings({ uiRadius: r.id })}
                      className={cn(
                        'min-h-[40px] rounded-[var(--ui-radius-md)] border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      )}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-[var(--text-secondary)]">Layout Density</span>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {UI_DENSITIES.map((d) => {
                  const active = (settings.uiDensity ?? 'comfortable') === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => void updateSettings({ uiDensity: d.id })}
                      className={cn(
                        'min-h-[40px] rounded-[var(--ui-radius-md)] border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]',
                        active
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                      )}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Editor Preferences */}
        <section className="space-y-4 rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-5">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Editor</h2>

          <div className="flex items-center justify-between">
            <label htmlFor="font-size" className="text-sm text-stone-600 dark:text-stone-300">
              Font Size ({settings.fontSize}px)
            </label>
            <input
              id="font-size"
              type="range"
              min={12}
              max={22}
              value={settings.fontSize}
              onChange={(e) => void updateSettings({ fontSize: Number(e.target.value) })}
              className="accent-amber-500"
            />
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="editor-width" className="text-sm text-stone-600 dark:text-stone-300">
              Editor Width
            </label>
            <select
              id="editor-width"
              value={settings.editorWidth}
              onChange={(e) =>
                void updateSettings({
                  editorWidth: e.target.value as 'narrow' | 'medium' | 'wide' | 'full',
                })
              }
              className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-800"
            >
              <option value="narrow">Narrow</option>
              <option value="medium">Medium</option>
              <option value="wide">Wide</option>
              <option value="full">Full Width</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="live-md-shortcuts" className="text-sm text-[var(--text-secondary)]">
              Obsidian-style Live Markdown Shortcuts (Rich mode)
            </label>
            <input
              id="live-md-shortcuts"
              type="checkbox"
              checked={settings.liveMarkdownShortcuts ?? true}
              onChange={(e) =>
                void updateSettings({ liveMarkdownShortcuts: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="auto-pair-brackets" className="text-sm text-[var(--text-secondary)]">
              Auto-Pair Brackets &amp; Quotes (Rich mode)
            </label>
            <input
              id="auto-pair-brackets"
              type="checkbox"
              checked={settings.autoPairBrackets ?? true}
              onChange={(e) =>
                void updateSettings({ autoPairBrackets: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <label htmlFor="enable-slash-commands" className="text-sm text-[var(--text-secondary)]">
              Enable Slash Commands (/)
            </label>
            <input
              id="enable-slash-commands"
              type="checkbox"
              checked={settings.enableSlashCommands ?? true}
              onChange={(e) =>
                void updateSettings({ enableSlashCommands: e.target.checked })
              }
              className="h-4 w-4 accent-[var(--accent-primary)]"
            />
          </div>
        </section>

        {/* Security & Encrypted Vault */}
        <SecuritySettingsSection />

        {/* Universal AI Hub */}
        <AiSettingsSection />

        {/* PlantUML Privacy & Server */}
        <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            PlantUML Rendering & Privacy
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Rendered SVGs are cached locally in IndexedDB. New diagrams are only sent to a PlantUML server when external rendering consent is enabled.
          </p>
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="plantuml-consent" className="text-sm text-stone-600 dark:text-stone-300">
              Allow external/local PlantUML server
            </label>
            <input
              id="plantuml-consent"
              type="checkbox"
              checked={settings.plantumlExternalConsent}
              onChange={(e) =>
                void updateSettings({ plantumlExternalConsent: e.target.checked })
              }
              className="h-4 w-4 accent-amber-500"
            />
          </div>
          <div>
            <label htmlFor="plantuml-url" className="block text-xs text-stone-500 dark:text-stone-400">
              PlantUML Server URL (e.g. http://localhost:8080 or https://www.plantuml.com/plantuml)
            </label>
            <input
              id="plantuml-url"
              type="url"
              value={settings.plantumlServerUrl}
              onChange={(e) => void updateSettings({ plantumlServerUrl: e.target.value })}
              placeholder="https://www.plantuml.com/plantuml"
              className="mt-1 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-800"
            />
          </div>
        </section>

        {/* Backup & Restore */}
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
            Backup & Data Management
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Export your entire local database (notes, folders, tags, projects, snippets, diagrams, and version history) as JSON or a Markdown folder ZIP.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void downloadFullBackupJson()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600"
            >
              <Download className="h-3.5 w-3.5" />
              Export Full JSON Backup
            </button>
            <button
              type="button"
              onClick={() => void downloadMarkdownFolderZip()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <FolderArchive className="h-3.5 w-3.5 text-amber-500" />
              Export Markdown Folder (.zip)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 pt-3 dark:border-stone-800">
            <select
              aria-label="Restore mode"
              value={restoreMode}
              onChange={(e) => setRestoreMode(e.target.value as RestoreMode)}
              className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800"
            >
              <option value="merge-skip">Merge (Skip Duplicates)</option>
              <option value="overwrite">Overwrite All Data</option>
            </select>

            <input
              ref={backupInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const text = await file.text();
                  const summary = await restoreFullBackupJson(text, restoreMode);
                  setBackupStatus(
                    `Restored ${summary.importedNotes} note(s), skipped ${summary.skippedDuplicates} duplicate(s).`
                  );
                } catch (err) {
                  setBackupStatus(
                    err instanceof Error ? err.message : 'Failed to restore backup.'
                  );
                }
              }}
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Upload className="h-3.5 w-3.5 text-amber-500" />
              Restore JSON Backup
            </button>

            <input
              ref={mdZipInputRef}
              type="file"
              accept=".zip"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const summary = await restoreMarkdownFolderZip(file);
                  setBackupStatus(
                    `Restored ${summary.importedNotes} Markdown note(s) and ${summary.totalRestored - summary.importedNotes} folder/attachment(s).`
                  );
                } catch (err) {
                  setBackupStatus(
                    err instanceof Error ? err.message : 'Failed to restore Markdown folder ZIP.'
                  );
                }
              }}
            />
            <button
              type="button"
              onClick={() => mdZipInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <FolderArchive className="h-3.5 w-3.5 text-amber-500" />
              Restore Markdown Folder (.zip)
            </button>
          </div>

          {backupStatus && (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-300">
              {backupStatus}
            </p>
          )}
        </section>

        {/* Cloud Backup & Sync */}
        <CloudBackupSection />

        {/* Storage */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Local IndexedDB Storage
            </h2>
          </div>
          <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
            {storageInfo
              ? `Using ${storageInfo.usageMB} MB of ${storageInfo.quotaMB} MB available browser quota.`
              : 'All notes are stored locally in IndexedDB.'}
          </p>
        </section>
      </div>
    </main>
  );
}
