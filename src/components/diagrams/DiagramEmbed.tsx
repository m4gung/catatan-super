import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { downloadPngFromSvg, downloadSvg } from '@/services/diagramExportService';
import { renderMermaidSvg } from '@/services/mermaidService';
import {
  DEFAULT_PUBLIC_PLANTUML_SERVER,
  renderPlantUmlSvg,
} from '@/services/plantumlService';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { cn } from '@/utils/cn';
import type { DiagramType } from '@/types/entities';

interface DiagramEmbedProps {
  type: DiagramType;
  source: string;
  title?: string;
}

export function DiagramEmbed({ type, source, title = 'diagram' }: DiagramEmbedProps) {
  const { settings, updateSettings } = useSettingsStore();
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsConsent, setNeedsConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isDark =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setNeedsConsent(false);

    async function render() {
      if (type === 'mermaid') {
        try {
          const res = await renderMermaidSvg(source, isDark);
          if (active) {
            setSvg(res.svg);
            setLoading(false);
          }
        } catch (err) {
          if (active) {
            setError(err instanceof Error ? err.message : 'Mermaid syntax error');
            setLoading(false);
          }
        }
        return;
      }

      const res = await renderPlantUmlSvg(source, {
        serverUrl: settings.plantumlServerUrl,
        externalConsent: settings.plantumlExternalConsent,
      });
      if (!active) return;
      if (res.status === 'ok') {
        setSvg(res.svg);
      } else if (res.status === 'consent-required') {
        setNeedsConsent(true);
      } else {
        setError(res.message);
      }
      setLoading(false);
    }

    void render();
    return () => {
      active = false;
    };
  }, [type, source, isDark, settings.plantumlServerUrl, settings.plantumlExternalConsent]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className={cn(
        'my-4 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-stone-900',
        isFullscreen && 'fixed inset-4 z-50 m-0 flex flex-col shadow-2xl'
      )}
    >
      {/* Toolbar */}
      <div className="no-print flex items-center justify-between border-b border-stone-200 bg-stone-50 px-3.5 py-2 text-xs dark:border-stone-800 dark:bg-stone-950/60">
        <span className="font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          {type}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.2).toFixed(2))))}
            className="rounded p-1 text-stone-500 hover:bg-stone-200 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-10 text-center text-[11px] text-stone-500">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.2).toFixed(2))))}
            className="rounded p-1 text-stone-500 hover:bg-stone-200 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="Copy source"
            aria-label="Copy diagram source"
            onClick={() => void handleCopy()}
            className="rounded p-1 text-stone-500 hover:bg-stone-200 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>

          {svg && (
            <>
              <button
                type="button"
                title="Download SVG"
                aria-label="Download SVG"
                onClick={() => downloadSvg(svg, title)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                <Download className="h-3.5 w-3.5" />
                SVG
              </button>
              <button
                type="button"
                title="Download PNG"
                aria-label="Download PNG"
                onClick={() => void downloadPngFromSvg(svg, title)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800"
              >
                PNG
              </button>
            </>
          )}

          <button
            type="button"
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            onClick={() => setIsFullscreen((v) => !v)}
            className="rounded p-1 text-stone-500 hover:bg-stone-200 dark:text-stone-400 dark:hover:bg-stone-800"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className={cn('diagram-print-area overflow-auto p-4', isFullscreen && 'flex-1')}>
        {loading && (
          <div className="py-6 text-center text-xs text-stone-400">
            Rendering {type} diagram...
          </div>
        )}

        {needsConsent && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-center dark:border-amber-500/30 dark:bg-amber-500/10">
            <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <div className="max-w-md text-xs text-stone-700 dark:text-stone-300">
              PlantUML rendering sends encoded diagram text to a configured PlantUML server and caches the SVG locally for offline use.
            </div>
            <button
              type="button"
              onClick={() =>
                void updateSettings({
                  plantumlExternalConsent: true,
                  plantumlServerUrl:
                    settings.plantumlServerUrl || DEFAULT_PUBLIC_PLANTUML_SERVER,
                })
              }
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
            >
              Allow & Render via PlantUML Server
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <div className="font-semibold">Diagram Render Error</div>
            <pre className="mt-1 whitespace-pre-wrap font-mono text-[11px]">{error}</pre>
          </div>
        )}

        {svg && !loading && (
          <div
            className="diagram-print-area flex justify-center transition-transform"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        )}
      </div>
    </div>
  );
}
