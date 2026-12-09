import { useMemo, useState } from 'react';
import hljs from 'highlight.js';
import { Braces, Check, Copy } from 'lucide-react';
import { formatJsonSafe } from '@/services/markdownService';

interface CodeBlockProProps {
  code: string;
  language?: string;
}

export function CodeBlockPro({ code, language = '' }: CodeBlockProProps) {
  const [copied, setCopied] = useState(false);
  const [displayCode, setDisplayCode] = useState(code);
  const [jsonError, setJsonError] = useState(false);

  // Sync when prop changes
  useMemo(() => {
    setDisplayCode(code);
    setJsonError(false);
  }, [code]);

  const lang = language.toLowerCase();

  const highlightedHtml = useMemo(() => {
    try {
      if (lang && hljs.getLanguage(lang)) {
        return hljs.highlight(displayCode, { language: lang }).value;
      }
      return hljs.highlightAuto(displayCode).value;
    } catch {
      return displayCode
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
  }, [displayCode, lang]);

  const lines = displayCode.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(displayCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  const handleFormatJson = () => {
    const formatted = formatJsonSafe(displayCode);
    if (formatted) {
      setDisplayCode(formatted);
      setJsonError(false);
    } else {
      setJsonError(true);
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-stone-200 bg-stone-900 text-stone-100 shadow-xs dark:border-stone-800">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b border-stone-800 bg-stone-950/70 px-3.5 py-2 text-xs">
        <span className="font-mono font-semibold uppercase tracking-wider text-amber-400">
          {lang || 'text'}
        </span>
        <div className="flex items-center gap-1.5">
          {lang === 'json' && (
            <button
              type="button"
              onClick={handleFormatJson}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-stone-300 hover:bg-stone-800 hover:text-white"
            >
              <Braces className="h-3.5 w-3.5 text-amber-400" />
              {jsonError ? 'Invalid JSON' : 'Format JSON'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-stone-300 hover:bg-stone-800 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code + Line Numbers */}
      <div className="flex overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed">
        <div
          aria-hidden="true"
          className="mr-4 select-none text-right text-stone-600"
        >
          {lines.map((_, i) => (
            <div key={i}>{i + 1}</div>
          ))}
        </div>
        <pre className="m-0 flex-1 bg-transparent p-0">
          <code
            className={lang ? `language-${lang}` : undefined}
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
        </pre>
      </div>
    </div>
  );
}
