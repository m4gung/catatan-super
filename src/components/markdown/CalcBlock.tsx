import { useMemo, useState } from 'react';
import { Calculator, Check, Copy } from 'lucide-react';
import { evaluateCalculationSheet } from '@/services/calculationEngine';

export function CalcBlock({ source }: { source: string }) {
  const [copied, setCopied] = useState(false);
  const sheet = useMemo(() => evaluateCalculationSheet(source), [source]);

  const handleCopy = async () => {
    const summary = sheet.lines
      .filter((l) => l.raw.trim())
      .map((l) => (l.formatted ? `${l.raw}  =>  ${l.formatted}` : l.raw))
      .join('\n');
    await navigator.clipboard?.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="my-3 overflow-hidden rounded-[var(--ui-radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-sidebar)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
          <Calculator className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          Smart Calculation
        </span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-[var(--ui-radius-sm)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="divide-y divide-[var(--border-subtle)]/60 font-mono text-xs">
        {sheet.lines.map((line) => {
          if (!line.raw.trim()) return null;
          if (line.raw.trim().startsWith('//') || line.raw.trim().startsWith('#')) {
            return (
              <div key={line.lineNumber} className="px-3.5 py-1.5 text-[var(--text-muted)] italic">
                {line.raw}
              </div>
            );
          }
          return (
            <div
              key={line.lineNumber}
              className="flex items-center justify-between gap-4 px-3.5 py-1.5"
            >
              <span className="truncate text-[var(--text-secondary)]">{line.raw}</span>
              {line.error ? (
                <span className="shrink-0 text-red-500">{line.error}</span>
              ) : (
                <span className="shrink-0 font-semibold text-[var(--accent-primary)]">
                  = {line.formatted}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
