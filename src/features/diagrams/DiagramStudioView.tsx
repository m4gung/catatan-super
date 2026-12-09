import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileCode2, Plus, Save, Trash2, Workflow } from 'lucide-react';
import { DiagramEmbed } from '@/components/diagrams/DiagramEmbed';
import { CodeMirrorEditor } from '@/components/editor/CodeMirrorEditor';
import { diagramRepository } from '@/database/repositories';
import { downloadDiagramSource } from '@/services/diagramExportService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { cn } from '@/utils/cn';
import type { DiagramType } from '@/types/entities';

const DEFAULT_PLANTUML = `@startuml
actor User
participant "Spring Boot API" as API
database PostgreSQL

User -> API: Login Request
API -> PostgreSQL: Validate User
PostgreSQL --> API: User Data
API --> User: Authentication Result
@enduml`;

const DEFAULT_MERMAID = `flowchart TD
    A[User] --> B[Frontend]
    B --> C[Spring Boot API]
    C --> D[(PostgreSQL)]`;

const TEMPLATES: { label: string; type: DiagramType; source: string }[] = [
  { label: 'PlantUML Sequence', type: 'plantuml', source: DEFAULT_PLANTUML },
  {
    label: 'PlantUML Class',
    type: 'plantuml',
    source: `@startuml\nclass Note {\n  +id: UUID\n  +title: String\n  +save()\n}\nclass Folder {\n  +id: UUID\n  +name: String\n}\nFolder "1" --> "*" Note\n@enduml`,
  },
  {
    label: 'PlantUML Use Case',
    type: 'plantuml',
    source: `@startuml\nleft to right direction\nactor Developer\nrectangle SuperNotes {\n  Developer -- (Write Markdown)\n  Developer -- (Render Diagrams)\n  Developer -- (Export PDF)\n}\n@enduml`,
  },
  { label: 'Mermaid Flowchart', type: 'mermaid', source: DEFAULT_MERMAID },
  {
    label: 'Mermaid Sequence',
    type: 'mermaid',
    source: `sequenceDiagram\n    User->>App: Create Note\n    App->>IndexedDB: Save Locally\n    IndexedDB-->>App: Ack`,
  },
  {
    label: 'Mermaid ER Diagram',
    type: 'mermaid',
    source: `erDiagram\n    FOLDER ||--o{ NOTE : contains\n    NOTE ||--o{ NOTE_VERSION : tracks`,
  },
];

export function DiagramStudioView() {
  const settings = useSettingsStore((s) => s.settings);
  const savedDiagrams = useLiveQuery(() => diagramRepository.getAll(), []) ?? [];
  const userDiagrams = savedDiagrams.filter((d) => !d.title.startsWith('Cached '));

  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('Authentication Flow');
  const [type, setType] = useState<DiagramType>('mermaid');
  const [source, setSource] = useState(DEFAULT_MERMAID);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const handleSave = async () => {
    const saved = await diagramRepository.saveDiagram({
      id: activeId,
      title: title.trim() || 'Untitled Diagram',
      type,
      source,
      cachedSvg: null,
    });
    setActiveId(saved.id);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1500);
  };

  const handleNew = (nextType: DiagramType) => {
    setActiveId(undefined);
    setType(nextType);
    setTitle(nextType === 'plantuml' ? 'New PlantUML Diagram' : 'New Mermaid Diagram');
    setSource(nextType === 'plantuml' ? DEFAULT_PLANTUML : DEFAULT_MERMAID);
  };

  return (
    <main className="flex h-full flex-1 overflow-hidden bg-white dark:bg-stone-950">
      {/* Saved Diagrams Sidebar */}
      <aside className="hidden w-64 flex-col border-r border-stone-200 bg-stone-50/70 lg:flex dark:border-stone-800 dark:bg-stone-900/50">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <Workflow className="h-4 w-4 text-amber-500" />
            <h1 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Diagram Studio
            </h1>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              title="New Mermaid"
              onClick={() => handleNew('mermaid')}
              className="rounded-md bg-amber-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-amber-600"
            >
              <Plus className="inline h-3 w-3" /> MMD
            </button>
            <button
              type="button"
              title="New PlantUML"
              onClick={() => handleNew('plantuml')}
              className="rounded-md border border-stone-300 px-2 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-200 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              PUML
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {userDiagrams.length === 0 ? (
            <p className="p-3 text-xs text-stone-400">
              No saved diagrams yet. Click Save to store in IndexedDB.
            </p>
          ) : (
            userDiagrams.map((d) => (
              <div
                key={d.id}
                className={cn(
                  'group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors',
                  activeId === d.id
                    ? 'bg-amber-500/15 font-medium text-amber-700 dark:text-amber-300'
                    : 'text-stone-700 hover:bg-stone-200/60 dark:text-stone-300 dark:hover:bg-stone-800'
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(d.id);
                    setTitle(d.title);
                    setType(d.type);
                    setSource(d.source);
                  }}
                  className="flex flex-1 flex-col truncate text-left"
                >
                  <span className="truncate font-medium">{d.title}</span>
                  <span className="text-[10px] uppercase text-stone-400">{d.type}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${d.title}`}
                  onClick={() => void diagramRepository.delete(d.id)}
                  className="hidden rounded p-1 text-stone-400 hover:text-red-500 group-hover:inline-flex"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Studio Workspace */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-2.5 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Diagram title"
              className="rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-semibold text-stone-900 focus:border-amber-400 focus:outline-none dark:text-stone-100"
            />
            <div className="flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-xs dark:border-stone-800 dark:bg-stone-900">
              {(['mermaid', 'plantuml'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setType(t);
                    if (t === 'plantuml' && !source.includes('@startuml')) {
                      setSource(DEFAULT_PLANTUML);
                    } else if (t === 'mermaid' && source.includes('@startuml')) {
                      setSource(DEFAULT_MERMAID);
                    }
                  }}
                  className={cn(
                    'rounded-md px-2.5 py-1 font-medium uppercase',
                    type === t
                      ? 'bg-white text-amber-600 shadow-xs dark:bg-stone-800 dark:text-amber-400'
                      : 'text-stone-500'
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              aria-label="Load diagram template"
              defaultValue=""
              onChange={(e) => {
                const tpl = TEMPLATES.find((t) => t.label === e.target.value);
                if (tpl) {
                  setType(tpl.type);
                  setSource(tpl.source);
                  setTitle(tpl.label);
                }
                e.target.value = '';
              }}
              className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-900"
            >
              <option value="" disabled>
                Templates...
              </option>
              {TEMPLATES.map((t) => (
                <option key={t.label} value={t.label}>
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                downloadDiagramSource(
                  source,
                  title,
                  type === 'plantuml' ? 'puml' : 'mmd'
                )
              }
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
            >
              <Download className="h-3.5 w-3.5" />
              .{type === 'plantuml' ? 'puml' : 'mmd'}
            </button>

            <button
              type="button"
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
            >
              <Save className="h-3.5 w-3.5" />
              {savedFeedback ? 'Saved!' : 'Save'}
            </button>
          </div>
        </header>

        <div className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-2">
          <div className="flex flex-col overflow-hidden border-b border-stone-200 p-4 lg:border-r lg:border-b-0 dark:border-stone-800">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-stone-500">
              <FileCode2 className="h-3.5 w-3.5 text-amber-500" />
              Source ({type.toUpperCase()})
            </div>
            <div className="flex-1 overflow-y-auto">
              <CodeMirrorEditor
                value={source}
                onChange={setSource}
                isDark={isDark}
                fontSize={settings.fontSize}
              />
            </div>
          </div>

          <div className="overflow-y-auto p-4">
            <DiagramEmbed type={type} source={source} title={title} />
          </div>
        </div>
      </div>
    </main>
  );
}
