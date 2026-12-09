import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Copy, Loader2, Sparkles, X } from 'lucide-react';
import { db } from '@/database/db';
import {
  loadAiConfig,
  retrieveRelevantNotesContext,
  runAiCompletion,
} from '@/services/aiService';

interface AiAssistantPanelProps {
  noteTitle: string;
  noteContent: string;
  onInsertOutput: (text: string) => void;
  onReplaceNote: (text: string) => void;
  onClose: () => void;
}

const QUICK_ACTIONS = [
  {
    id: 'summarize',
    label: 'Summarize',
    prompt: 'Summarize this note into concise bullet points.',
  },
  {
    id: 'grammar',
    label: 'Fix Grammar',
    prompt: 'Improve grammar, clarity, and structure while preserving the original meaning and Markdown formatting.',
  },
  {
    id: 'tasks',
    label: 'Extract Tasks',
    prompt: 'Extract all actionable items as a Markdown checklist (- [ ] Task).',
  },
  {
    id: 'calc',
    label: 'Generate Calc',
    prompt: 'Convert the numbers/costs mentioned into a ```calc block with clear variables and formulas.',
  },
];

export function AiAssistantPanel({
  noteTitle,
  noteContent,
  onInsertOutput,
  onReplaceNote,
  onClose,
}: AiAssistantPanelProps) {
  const [customPrompt, setCustomPrompt] = useState('');
  const [useWorkspaceRag, setUseWorkspaceRag] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const allNotes = useLiveQuery(() => db.notes.toArray(), []) ?? [];

  const handleRun = async (instruction: string) => {
    const cfg = loadAiConfig();
    setLoading(true);
    setError(null);
    try {
      const ragContext = useWorkspaceRag
        ? retrieveRelevantNotesContext(instruction, allNotes)
        : '';
      const userPrompt = [
        `Active Note Title: ${noteTitle}`,
        `Active Note Content:\n${noteContent.slice(0, 6000)}`,
        ragContext ? `Related Workspace Notes:\n${ragContext}` : '',
        `Task: ${instruction}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const result = await runAiCompletion(
        cfg,
        'You are SuperNotes AI, a concise, accurate writing and productivity assistant. Output clean Markdown.',
        userPrompt
      );
      setOutput(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message}. Check your AI Provider settings (Ollama or BYOK API key) in Settings.`
          : 'AI request failed'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <aside
      aria-label="SuperNotes AI Assistant"
      className="no-print border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4 text-xs"
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
          <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" />
          SuperNotes AI Assistant ({loadAiConfig().provider} · {loadAiConfig().model})
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI assistant"
          className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-2.5 flex flex-wrap gap-1.5">
        {QUICK_ACTIONS.map((a) => (
          <button
            key={a.id}
            type="button"
            disabled={loading}
            onClick={() => void handleRun(a.prompt)}
            className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-50"
          >
            {a.label}
          </button>
        ))}
        <label className="inline-flex cursor-pointer items-center gap-1.5 px-2 text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={useWorkspaceRag}
            onChange={(e) => setUseWorkspaceRag(e.target.checked)}
            className="accent-[var(--accent-primary)]"
          />
          Search all notes (Local RAG)
        </label>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (customPrompt.trim()) void handleRun(customPrompt.trim());
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="Ask AI about this note or your workspace..."
          className="flex-1 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-1.5 text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !customPrompt.trim()}
          className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Ask AI
        </button>
      </form>

      {error && (
        <p className="mt-2 rounded-[var(--ui-radius-md)] border border-red-300 bg-red-50 px-3 py-2 text-red-700 dark:border-red-500/40 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </p>
      )}

      {output && (
        <div className="mt-3 space-y-2 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-3">
          <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--text-primary)]">
            {output}
          </pre>
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2">
            <button
              type="button"
              onClick={() => onInsertOutput(`\n\n${output}\n`)}
              className="rounded-[var(--ui-radius-sm)] bg-[var(--accent-primary)] px-2.5 py-1 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              Insert into Note
            </button>
            <button
              type="button"
              onClick={() => onReplaceNote(output)}
              className="rounded-[var(--ui-radius-sm)] border border-[var(--border-subtle)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Replace Note
            </button>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard?.writeText(output);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1 rounded-[var(--ui-radius-sm)] border border-[var(--border-subtle)] px-2.5 py-1 font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
