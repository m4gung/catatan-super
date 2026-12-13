import type { Note } from '@/types/entities';

export type AiProviderId =
  | 'ollama'
  | 'lmstudio'
  | 'openai'
  | 'openrouter'
  | 'groq'
  | 'anthropic'
  | 'gemini'
  | 'custom';

export interface AiProviderConfig {
  provider: AiProviderId;
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature: number;
}

export interface AiProviderPreset {
  id: AiProviderId;
  label: string;
  isLocal: boolean;
  defaultBaseUrl: string;
  defaultModel: string;
  requiresKey: boolean;
}

export const AI_PROVIDER_PRESETS: AiProviderPreset[] = [
  {
    id: 'ollama',
    label: 'Ollama (Local Offline)',
    isLocal: true,
    defaultBaseUrl: 'http://localhost:11434',
    defaultModel: 'llama3.2',
    requiresKey: false,
  },
  {
    id: 'lmstudio',
    label: 'LM Studio (Local)',
    isLocal: true,
    defaultBaseUrl: 'http://localhost:1234/v1',
    defaultModel: 'local-model',
    requiresKey: false,
  },
  {
    id: 'openai',
    label: 'OpenAI',
    isLocal: false,
    defaultBaseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    isLocal: false,
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    requiresKey: true,
  },
  {
    id: 'groq',
    label: 'Groq',
    isLocal: false,
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    isLocal: false,
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    defaultModel: 'claude-3-5-sonnet-latest',
    requiresKey: true,
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    isLocal: false,
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    defaultModel: 'gemini-2.0-flash',
    requiresKey: true,
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-Compatible',
    isLocal: false,
    defaultBaseUrl: 'http://localhost:8000/v1',
    defaultModel: 'default',
    requiresKey: false,
  },
];

const AI_CONFIG_KEY = 'supernotes.aiConfig';

export const DEFAULT_AI_CONFIG: AiProviderConfig = {
  provider: 'ollama',
  baseUrl: 'http://localhost:11434',
  apiKey: '',
  model: 'llama3.2',
  temperature: 0.3,
};

export function loadAiConfig(): AiProviderConfig {
  if (typeof localStorage === 'undefined') return DEFAULT_AI_CONFIG;
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY);
    if (!raw) return DEFAULT_AI_CONFIG;
    return { ...DEFAULT_AI_CONFIG, ...(JSON.parse(raw) as Partial<AiProviderConfig>) };
  } catch {
    return DEFAULT_AI_CONFIG;
  }
}

export function saveAiConfig(cfg: AiProviderConfig): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
}

export async function fetchOllamaModels(baseUrl = 'http://localhost:11434'): Promise<string[]> {
  const clean = baseUrl.replace(/\/+$/, '');
  const res = await fetch(`${clean}/api/tags`);
  if (!res.ok) throw new Error(`Ollama unreachable (${res.status})`);
  const data = (await res.json()) as { models?: { name: string }[] };
  return (data.models ?? []).map((m) => m.name);
}

export async function runAiCompletion(
  cfg: AiProviderConfig,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const base = cfg.baseUrl.replace(/\/+$/, '');

  if (cfg.provider === 'ollama') {
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: cfg.model,
        stream: false,
        options: { temperature: cfg.temperature },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Ollama error (${res.status})`);
    const data = (await res.json()) as { message?: { content?: string } };
    return data.message?.content?.trim() ?? '';
  }

  if (cfg.provider === 'anthropic') {
    const res = await fetch(`${base}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: 2048,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic error (${res.status})`);
    const data = (await res.json()) as { content?: { text?: string }[] };
    return data.content?.[0]?.text?.trim() ?? '';
  }

  if (cfg.provider === 'gemini') {
    const url = `${base}/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: cfg.temperature },
      }),
    });
    if (!res.ok) throw new Error(`Gemini error (${res.status})`);
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
  }

  // OpenAI-compatible (OpenAI, OpenRouter, Groq, LM Studio, Custom)
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: cfg.model,
      temperature: cfg.temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`AI provider error (${res.status})`);
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}

export async function testAiConnection(cfg: AiProviderConfig): Promise<string> {
  const reply = await runAiCompletion(
    cfg,
    'Reply with a single short phrase.',
    'Say "Connected to SuperNotes AI"'
  );
  return reply || 'Connected';
}

/**
 * Returns false if a note is locked, encrypted, or marked as a credential record.
 */
export function isNoteAllowedForAi(note: Pick<Note, 'isLocked' | 'isCredential' | 'encryptedEnvelope'>): boolean {
  return !note.isLocked && !note.isCredential && !note.encryptedEnvelope;
}

/**
 * Local-first keyword RAG retrieval across active, unlocked, non-credential notes.
 */
export function retrieveRelevantNotesContext(
  query: string,
  notes: Note[],
  maxNotes = 4
): string {
  const terms = query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length >= 2);
  if (terms.length === 0) return '';

  const scored = notes
    .filter((n) => n.deletedAt === null && !n.isArchived && isNoteAllowedForAi(n))
    .map((n) => {
      const hay = `${n.title}\n${n.tags.join(' ')}\n${n.content}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (hay.includes(term)) score += 1;
        if (n.title.toLowerCase().includes(term)) score += 2;
      }
      return { note: n, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxNotes);

  return scored
    .map((s) => `### ${s.note.title}\n${s.note.content.slice(0, 1200)}`)
    .join('\n\n---\n\n');
}
