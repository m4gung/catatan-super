import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Code2, Plus, Search, ShieldAlert, Star, Trash2 } from 'lucide-react';
import { CodeBlockPro } from '@/components/markdown/CodeBlockPro';
import { snippetRepository } from '@/database/repositories';
import { redactSecrets, scanSecrets } from '@/services/secretScanner';
import { cn } from '@/utils/cn';

const LANGUAGES = [
  'typescript',
  'javascript',
  'java',
  'python',
  'sql',
  'bash',
  'yaml',
  'json',
  'dockerfile',
  'nginx',
];

export function SnippetsView() {
  const snippets = useLiveQuery(() => snippetRepository.getAll(), []) ?? [];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [langFilter, setLangFilter] = useState<string>('all');

  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('typescript');
  const [description, setDescription] = useState('');
  const [code, setCode] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snippets.filter((s) => {
      if (langFilter !== 'all' && s.language !== langFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [snippets, search, langFilter]);

  const active = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;
  const activeSecrets = active ? scanSecrets(active.code) : [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;
    const created = await snippetRepository.create({
      title,
      language,
      description,
      code,
    });
    setSelectedId(created.id);
    setTitle('');
    setDescription('');
    setCode('');
    setIsCreating(false);
  };

  return (
    <main className="flex h-full flex-1 overflow-hidden bg-white dark:bg-stone-950">
      {/* Left List */}
      <aside className="flex w-80 flex-col border-r border-stone-200 bg-stone-50/60 dark:border-stone-800 dark:bg-stone-900/40">
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-amber-500" />
            <h1 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Code Snippets
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-600"
          >
            <Plus className="h-3.5 w-3.5" />
            New
          </button>
        </div>

        <div className="space-y-2 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search snippets..."
              className="w-full rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-amber-400 focus:outline-none dark:border-stone-800 dark:bg-stone-900"
            />
          </div>
          <select
            aria-label="Filter by language"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-800 dark:bg-stone-900"
          >
            <option value="all">All Languages</option>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-2 pb-4">
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-xs text-stone-400">
              No snippets saved yet.
            </p>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setSelectedId(s.id);
                }}
                className={cn(
                  'w-full rounded-xl p-3 text-left transition-colors',
                  active?.id === s.id && !isCreating
                    ? 'bg-amber-500/15 ring-1 ring-amber-500/40'
                    : 'hover:bg-stone-200/60 dark:hover:bg-stone-800/70'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {s.title}
                  </span>
                  {s.isFavorite && (
                    <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />
                  )}
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-stone-400">
                  <span className="uppercase">{s.language}</span>
                  <span>{new Date(s.updatedAt).toLocaleDateString()}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 overflow-y-auto p-6">
        {isCreating ? (
          <form onSubmit={handleCreate} className="mx-auto max-w-2xl space-y-4">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
              New Code Snippet
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Snippet title"
                className="sm:col-span-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-stone-800 dark:bg-stone-900"
              />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-stone-800 dark:bg-stone-900"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm dark:border-stone-800 dark:bg-stone-900"
            />
            <textarea
              required
              rows={10}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste code here (never executed)..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 p-3 font-mono text-xs dark:border-stone-800 dark:bg-stone-900"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium dark:border-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600"
              >
                Save Snippet
              </button>
            </div>
          </form>
        ) : active ? (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                  {active.title}
                </h2>
                {active.description && (
                  <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                    {active.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Toggle favorite"
                  onClick={() =>
                    void snippetRepository.update(active.id, {
                      isFavorite: !active.isFavorite,
                    })
                  }
                  className="rounded-lg p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  <Star
                    className={cn(
                      'h-4 w-4',
                      active.isFavorite && 'fill-amber-400 text-amber-400'
                    )}
                  />
                </button>
                <button
                  type="button"
                  aria-label="Delete snippet"
                  onClick={() => void snippetRepository.delete(active.id)}
                  className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {activeSecrets.length > 0 && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                <span className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  Detected {activeSecrets.length} potential secret(s) ({activeSecrets[0].type}).
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void snippetRepository.update(active.id, {
                      code: redactSecrets(active.code),
                    })
                  }
                  className="shrink-0 rounded-md bg-amber-500 px-2.5 py-1 font-semibold text-white hover:bg-amber-600"
                >
                  Redact Secrets
                </button>
              </div>
            )}

            <CodeBlockPro code={active.code} language={active.language} />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Code2 className="h-10 w-10 text-amber-500/70" />
            <h2 className="mt-3 text-base font-semibold text-stone-800 dark:text-stone-200">
              Your Code Snippet Library
            </h2>
            <p className="mt-1 max-w-sm text-xs text-stone-400">
              Store reusable SQL, Spring Boot, TypeScript, Docker, and Nginx snippets locally.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
