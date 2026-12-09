import { useState } from 'react';
import { Bot, CheckCircle2, RefreshCw } from 'lucide-react';
import {
  AI_PROVIDER_PRESETS,
  fetchOllamaModels,
  loadAiConfig,
  saveAiConfig,
  testAiConnection,
  type AiProviderConfig,
  type AiProviderId,
} from '@/services/aiService';

export function AiSettingsSection() {
  const [cfg, setCfg] = useState<AiProviderConfig>(() => loadAiConfig());
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const activePreset = AI_PROVIDER_PRESETS.find((p) => p.id === cfg.provider) ?? AI_PROVIDER_PRESETS[0];

  const updateCfg = (patch: Partial<AiProviderConfig>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    saveAiConfig(next);
  };

  const handleSelectProvider = (provider: AiProviderId) => {
    const preset = AI_PROVIDER_PRESETS.find((p) => p.id === provider);
    if (!preset) return;
    updateCfg({
      provider,
      baseUrl: preset.defaultBaseUrl,
      model: preset.defaultModel,
    });
    setStatus(null);
  };

  return (
    <section
      aria-labelledby="ai-hub-heading"
      className="space-y-4 rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 id="ai-hub-heading" className="text-sm font-semibold text-[var(--text-primary)]">
            SuperNotes AI Hub (Local Ollama &amp; BYOK)
          </h2>
        </div>
        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
          {activePreset.isLocal ? '100% Local Offline' : 'Cloud BYOK'}
        </span>
      </div>

      <p className="text-xs text-[var(--text-secondary)]">
        Use local Ollama/LM Studio offline or connect your own API key (stored locally on this device).
      </p>

      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <div>
          <label htmlFor="ai-provider" className="mb-1 block font-medium text-[var(--text-secondary)]">
            AI Provider
          </label>
          <select
            id="ai-provider"
            value={cfg.provider}
            onChange={(e) => handleSelectProvider(e.target.value as AiProviderId)}
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-[var(--text-primary)]"
          >
            {AI_PROVIDER_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ai-model" className="mb-1 block font-medium text-[var(--text-secondary)]">
            Model Name
          </label>
          <input
            id="ai-model"
            type="text"
            value={cfg.model}
            onChange={(e) => updateCfg({ model: e.target.value })}
            placeholder={activePreset.defaultModel}
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label htmlFor="ai-base-url" className="mb-1 block font-medium text-[var(--text-secondary)]">
            Endpoint Base URL
          </label>
          <input
            id="ai-base-url"
            type="url"
            value={cfg.baseUrl}
            onChange={(e) => updateCfg({ baseUrl: e.target.value })}
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label htmlFor="ai-api-key" className="mb-1 block font-medium text-[var(--text-secondary)]">
            API Key {activePreset.requiresKey ? '(Required)' : '(Optional)'}
          </label>
          <input
            id="ai-api-key"
            type="password"
            value={cfg.apiKey}
            onChange={(e) => updateCfg({ apiKey: e.target.value })}
            placeholder={activePreset.isLocal ? 'Not needed for local runtime' : 'sk-...'}
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-app)] px-3 py-1.5 text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          disabled={testing}
          onClick={async () => {
            setTesting(true);
            setStatus(null);
            try {
              const reply = await testAiConnection(cfg);
              setStatus(`Connected: ${reply}`);
            } catch (err) {
              setStatus(err instanceof Error ? err.message : 'Connection failed');
            } finally {
              setTesting(false);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-1.5 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          {testing ? 'Testing...' : 'Test Connection'}
        </button>

        {cfg.provider === 'ollama' && (
          <button
            type="button"
            onClick={async () => {
              try {
                const models = await fetchOllamaModels(cfg.baseUrl);
                setOllamaModels(models);
                if (models.length > 0 && !models.includes(cfg.model)) {
                  updateCfg({ model: models[0] });
                }
                setStatus(
                  models.length > 0
                    ? `Found ${models.length} local Ollama model(s).`
                    : 'Ollama is running, but no models are pulled yet.'
                );
              } catch (err) {
                setStatus(err instanceof Error ? err.message : 'Failed to fetch Ollama models');
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] px-3 py-1.5 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Fetch Local Models
          </button>
        )}
      </div>

      {ollamaModels.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ollamaModels.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateCfg({ model: m })}
              className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
            >
              {m}
            </button>
          ))}
        </div>
      )}

      {status && (
        <p className="text-xs font-medium text-[var(--accent-primary)]">{status}</p>
      )}
    </section>
  );
}
