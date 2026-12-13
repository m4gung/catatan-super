import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye, EyeOff, KeyRound, RefreshCw, Shield } from 'lucide-react';
import { generateSecurePassword } from '@/services/security/cryptoService';
import type { CredentialRecord } from '@/types/entities';

interface CredentialRecordEditorProps {
  value: CredentialRecord;
  disabled?: boolean;
  onChange: (next: CredentialRecord) => void;
}

export function CredentialRecordEditor({
  value,
  disabled = false,
  onChange,
}: CredentialRecordEditorProps) {
  const [revealPassword, setRevealPassword] = useState(false);
  const [revealApiKey, setRevealApiKey] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    };
  }, []);

  const copyWithAutoClear = async (field: string, secret?: string) => {
    if (!secret) return;
    await navigator.clipboard?.writeText(secret);
    setCopiedField(field);
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    // Clear clipboard after 30 seconds to reduce exposure of copied secrets
    clearTimerRef.current = window.setTimeout(() => {
      void navigator.clipboard?.writeText('').catch(() => {});
      setCopiedField((cur) => (cur === field ? null : cur));
    }, 30_000);
  };

  return (
    <div className="space-y-4 rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--accent-primary)]" />
          <span className="text-sm font-semibold text-[var(--text-primary)]">
            Encrypted Credential Record
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)]">
          <Shield className="h-3 w-3 text-[var(--accent-primary)]" />
          AES-256-GCM Protected · AI Isolated
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
        <div>
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            Service / Website URL
          </label>
          <input
            type="text"
            disabled={disabled}
            value={value.serviceUrl ?? ''}
            onChange={(e) => onChange({ ...value, serviceUrl: e.target.value })}
            placeholder="https://console.example.com"
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            Username / Email
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              disabled={disabled}
              value={value.username ?? ''}
              onChange={(e) => onChange({ ...value, username: e.target.value })}
              placeholder="admin@example.com"
              className="flex-1 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 text-[var(--text-primary)]"
            />
            <button
              type="button"
              title="Copy username"
              onClick={() => void copyWithAutoClear('username', value.username)}
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 hover:bg-[var(--bg-hover)]"
            >
              {copiedField === 'username' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            Password / Secret
          </label>
          <div className="flex flex-wrap gap-1.5">
            <input
              type={revealPassword ? 'text' : 'password'}
              disabled={disabled}
              value={value.password ?? ''}
              onChange={(e) => onChange({ ...value, password: e.target.value })}
              placeholder="••••••••••••"
              className="min-w-[200px] flex-1 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 font-mono text-[var(--text-primary)]"
            />
            <button
              type="button"
              title={revealPassword ? 'Hide password' : 'Reveal password'}
              onClick={() => setRevealPassword((r) => !r)}
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 hover:bg-[var(--bg-hover)]"
            >
              {revealPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              title="Copy password (auto-clears in 30s)"
              onClick={() => void copyWithAutoClear('password', value.password)}
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 hover:bg-[var(--bg-hover)]"
            >
              {copiedField === 'password' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...value, password: generateSecurePassword(20) })}
              className="inline-flex items-center gap-1 rounded-[var(--ui-radius-md)] bg-[var(--accent-primary)] px-3 py-2 font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Generate
            </button>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            API Key / Token (Optional)
          </label>
          <div className="flex gap-1.5">
            <input
              type={revealApiKey ? 'text' : 'password'}
              disabled={disabled}
              value={value.apiKey ?? ''}
              onChange={(e) => onChange({ ...value, apiKey: e.target.value })}
              placeholder="sk-... / ghp_..."
              className="flex-1 rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 font-mono text-[var(--text-primary)]"
            />
            <button
              type="button"
              title={revealApiKey ? 'Hide API key' : 'Reveal API key'}
              onClick={() => setRevealApiKey((r) => !r)}
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 hover:bg-[var(--bg-hover)]"
            >
              {revealApiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              title="Copy API key (auto-clears in 30s)"
              onClick={() => void copyWithAutoClear('apiKey', value.apiKey)}
              className="rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-2.5 hover:bg-[var(--bg-hover)]"
            >
              {copiedField === 'apiKey' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block font-medium text-[var(--text-secondary)]">
            Recovery / SSH / Private Notes
          </label>
          <textarea
            rows={4}
            disabled={disabled}
            value={value.notes ?? ''}
            onChange={(e) => onChange({ ...value, notes: e.target.value })}
            placeholder="2FA backup codes, database host/port, SSH key notes..."
            className="w-full rounded-[var(--ui-radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-panel)] px-3 py-2 font-mono text-[var(--text-primary)]"
          />
        </div>
      </div>

      {copiedField && (
        <p className="text-[11px] text-[var(--text-muted)]">
          Copied {copiedField} to clipboard (auto-clears in 30 seconds).
        </p>
      )}
    </div>
  );
}
