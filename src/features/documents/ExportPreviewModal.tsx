import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileDown,
  FileText,
  Printer,
  ShieldAlert,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MarkdownPreview } from '@/components/markdown/MarkdownPreview';
import { db } from '@/database/db';
import {
  downloadDocx,
  downloadHtml,
  downloadHtmlZip,
  downloadPdf,
  downloadTxt,
  extractTableOfContents,
  triggerBlobDownload,
} from '@/services/documentExportService';
import { sanitizeFilename } from '@/services/diagramExportService';
import { parseMarkdownToDocumentAst } from '@/services/export/documentAst';
import { EXPORT_TEMPLATES } from '@/services/export/exportTemplates';
import {
  validateExportDocument,
  type ExportValidationResult,
} from '@/services/export/exportValidator';
import { downloadMarkdownFile } from '@/services/markdownService';
import { renderMermaidSvg } from '@/services/mermaidService';
import { renderPlantUmlSvg } from '@/services/plantumlService';
import { redactSecrets, scanSecrets } from '@/services/secretScanner';
import { useSettingsStore } from '@/stores/useSettingsStore';

interface ExportPreviewModalProps {
  title: string;
  content: string;
  onClose: () => void;
}

export function ExportPreviewModal({ title, content, onClose }: ExportPreviewModalProps) {
  const [templateId, setTemplateId] = useState('simple-notes');
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'Letter' | 'Legal'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [marginMm, setMarginMm] = useState(20);
  const [fontFamily, setFontFamily] = useState<'sans' | 'serif' | 'mono'>('sans');
  const [author, setAuthor] = useState('SuperNotes User');
  const [includeToc, setIncludeToc] = useState(false);
  const [includeMetadata, setIncludeMetadata] = useState(false);
  const [includeDiagrams, setIncludeDiagrams] = useState(true);
  const [includeAttachments, setIncludeAttachments] = useState(true);
  const [redact, setRedact] = useState(false);
  const [headerText, setHeaderText] = useState(title || 'SuperNotes Document');
  const [footerText, setFooterText] = useState('Exported from SuperNotes');
  const [zoom, setZoom] = useState(1);
  const [exportingDocx, setExportingDocx] = useState(false);
  const settings = useSettingsStore((s) => s.settings);
  const [validation, setValidation] = useState<ExportValidationResult | null>(null);
  const [diagramSvgs, setDiagramSvgs] = useState<Record<string, string>>({});
  const [renderingDiagrams, setRenderingDiagrams] = useState(false);

  const secrets = useMemo(() => scanSecrets(content), [content]);
  const effectiveContent = useMemo(
    () => (redact ? redactSecrets(content) : content),
    [content, redact]
  );
  const ast = useMemo(
    () => parseMarkdownToDocumentAst(effectiveContent),
    [effectiveContent]
  );
  const toc = useMemo(
    () => (includeToc ? extractTableOfContents(effectiveContent) : []),
    [includeToc, effectiveContent]
  );

  useEffect(() => {
    let active = true;
    async function prepareDiagramsAndValidate() {
      setRenderingDiagrams(true);
      const svgs: Record<string, string> = {};
      const allDiagrams = await db.diagrams.toArray();
      for (const d of allDiagrams) {
        if (d.cachedSvg) svgs[d.source.trim()] = d.cachedSvg;
      }

      // Render any uncached Mermaid / PlantUML blocks in AST so PDF/DOCX/HTML include them
      for (const node of ast) {
        if (node.type !== 'diagram') continue;
        const src = node.source.trim();
        if (!src || svgs[src]) continue;

        if (node.diagramType === 'mermaid') {
          try {
            const res = await renderMermaidSvg(src, false);
            svgs[src] = res.svg;
          } catch {
            // validation will report if diagram failed
          }
        } else if (node.diagramType === 'plantuml') {
          const res = await renderPlantUmlSvg(src, {
            serverUrl: settings.plantumlServerUrl,
            externalConsent: settings.plantumlExternalConsent,
          });
          if (res.status === 'ok') {
            svgs[src] = res.svg;
          }
        }
      }

      const res = await validateExportDocument(ast, svgs);
      if (active) {
        setDiagramSvgs(svgs);
        setValidation(res);
        setRenderingDiagrams(false);
      }
    }
    void prepareDiagramsAndValidate();
    return () => {
      active = false;
    };
  }, [ast, settings.plantumlServerUrl, settings.plantumlExternalConsent]);

  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const tpl = EXPORT_TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    const today = new Date().toISOString().slice(0, 10);
    setPaperSize(tpl.paperSize);
    setOrientation(tpl.orientation);
    setMarginMm(tpl.marginMm);
    setFontFamily(tpl.fontFamily);
    setIncludeToc(tpl.includeToc);
    setIncludeMetadata(tpl.includeMetadata);
    setHeaderText(
      tpl.headerTemplate.replace('{title}', title || 'Untitled').replace('{author}', author).replace('{date}', today)
    );
    setFooterText(
      tpl.footerTemplate.replace('{title}', title || 'Untitled').replace('{author}', author).replace('{date}', today)
    );
  };

  const commonExportOptions = {
    title,
    content: effectiveContent,
    author,
    createdAt: new Date().toISOString().slice(0, 10),
    includeToc,
    includeMetadata,
    includeDiagrams,
    includeAttachments,
    headerText,
    footerText,
    paperSize,
    orientation,
    marginMm,
    diagramSvgs,
  };

  const [exportingPdf, setExportingPdf] = useState(false);
  const [pdfMessage, setPdfMessage] = useState<string | null>(null);

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setPdfMessage(null);
    try {
      const res = await downloadPdf(commonExportOptions);
      if (res.savedPath) {
        setPdfMessage(`PDF saved to ${res.savedPath}`);
      }
    } catch (err) {
      setPdfMessage(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    setExportingDocx(true);
    try {
      await downloadDocx(commonExportOptions);
    } finally {
      setExportingDocx(false);
    }
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      {
        title,
        author,
        exportedAt: new Date().toISOString(),
        ast,
        markdown: effectiveContent,
      },
      null,
      2
    );
    triggerBlobDownload(
      new Blob([payload], { type: 'application/json;charset=utf-8' }),
      `${sanitizeFilename(title)}.json`
    );
  };

  const previewFontClass =
    fontFamily === 'serif'
      ? 'font-serif'
      : fontFamily === 'mono'
        ? 'font-mono'
        : 'font-sans';

  return (
    <div className="print-ancestor fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="Document Export Preview"
        className="print-modal flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        {/* Header */}
        <div className="no-print flex items-center justify-between border-b border-stone-200 px-5 py-3 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Document Export Studio
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              aria-label="Zoom out preview"
              onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.1).toFixed(2))))}
              className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span>{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              aria-label="Zoom in preview"
              onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
              className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Close export preview"
              onClick={onClose}
              className="ml-2 rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="print-ancestor flex flex-1 overflow-hidden">
          {/* Options Sidebar */}
          <aside className="no-print w-80 space-y-3 overflow-y-auto border-r border-stone-200 bg-stone-50/70 p-4 text-xs dark:border-stone-800 dark:bg-stone-950/60">
            <div>
              <label className="block font-medium text-stone-600 dark:text-stone-300">
                Export Template
              </label>
              <select
                aria-label="Export template"
                value={templateId}
                onChange={(e) => applyTemplate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-900"
              >
                {EXPORT_TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium text-stone-600 dark:text-stone-300">
                  Paper Size
                </label>
                <select
                  value={paperSize}
                  onChange={(e) => setPaperSize(e.target.value as 'A4' | 'A3' | 'Letter' | 'Legal')}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-900"
                >
                  <option value="A4">A4</option>
                  <option value="A3">A3</option>
                  <option value="Letter">Letter</option>
                  <option value="Legal">Legal</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-stone-600 dark:text-stone-300">
                  Orientation
                </label>
                <select
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-900"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium text-stone-600 dark:text-stone-300">
                  Margins
                </label>
                <select
                  value={marginMm}
                  onChange={(e) => setMarginMm(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-900"
                >
                  <option value={15}>15 mm (Narrow)</option>
                  <option value={20}>20 mm (Normal)</option>
                  <option value={25}>25 mm (Wide)</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-stone-600 dark:text-stone-300">
                  Typography
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value as 'sans' | 'serif' | 'mono')}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2 py-1.5 dark:border-stone-700 dark:bg-stone-900"
                >
                  <option value="sans">Sans-serif</option>
                  <option value="serif">Serif</option>
                  <option value="mono">Monospace</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-stone-600 dark:text-stone-300">
                Author
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium text-stone-600 dark:text-stone-300">
                  Header
                </label>
                <input
                  type="text"
                  value={headerText}
                  onChange={(e) => setHeaderText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
              <div>
                <label className="block font-medium text-stone-600 dark:text-stone-300">
                  Footer
                </label>
                <input
                  type="text"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-2 py-1 dark:border-stone-700 dark:bg-stone-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={includeToc}
                  onChange={(e) => setIncludeToc(e.target.checked)}
                  className="accent-amber-500"
                />
                Table of Contents
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={includeMetadata}
                  onChange={(e) => setIncludeMetadata(e.target.checked)}
                  className="accent-amber-500"
                />
                Author & Date
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={includeDiagrams}
                  onChange={(e) => setIncludeDiagrams(e.target.checked)}
                  className="accent-amber-500"
                />
                Diagrams
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={includeAttachments}
                  onChange={(e) => setIncludeAttachments(e.target.checked)}
                  className="accent-amber-500"
                />
                Attachments
              </label>
            </div>

            {/* Validation Summary */}
            {validation && (
              <div
                className={`rounded-xl border p-2.5 ${
                  validation.warnings.length > 0 || !validation.valid
                    ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {validation.warnings.length > 0 || !validation.valid ? (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  )}
                  Quality Check: {validation.stats.headings}h · {validation.stats.tables}t · {validation.stats.images}img · {validation.stats.diagrams}diag
                </div>
                {validation.warnings.slice(0, 2).map((w, idx) => (
                  <p key={idx} className="mt-1 text-[11px] opacity-90">
                    • {w}
                  </p>
                ))}
              </div>
            )}

            {secrets.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
                <div className="flex items-center gap-1.5 font-semibold">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  {secrets.length} potential secret(s) detected
                </div>
                <label className="mt-1.5 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={redact}
                    onChange={(e) => setRedact(e.target.checked)}
                    className="accent-amber-500"
                  />
                  Redact secrets before export
                </label>
              </div>
            )}

            {/* Export Actions */}
            <div className="space-y-2 pt-1">
              {renderingDiagrams && (
                <p className="text-[11px] text-amber-600">Preparing diagrams for export...</p>
              )}
              <button
                type="button"
                disabled={renderingDiagrams || exportingPdf}
                onClick={() => void handleExportPdf()}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-3 py-2 font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
              >
                <Printer className="h-4 w-4" />
                {exportingPdf ? 'Generating PDF...' : 'Print / Save PDF'}
              </button>
              {pdfMessage && (
                <p className="rounded-lg border border-stone-200 bg-stone-100 px-2.5 py-1.5 text-[11px] break-all text-stone-700 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200">
                  {pdfMessage}
                </p>
              )}
              <button
                type="button"
                disabled={exportingDocx || renderingDiagrams}
                onClick={() => void handleExportDocx()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 font-semibold text-stone-800 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
              >
                <FileDown className="h-4 w-4 text-amber-500" />
                {exportingDocx ? 'Generating .docx...' : 'Export Word (.docx)'}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => void downloadHtml(commonExportOptions)}
                  className="rounded-lg border border-stone-200 px-2 py-1.5 font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  HTML (.html)
                </button>
                <button
                  type="button"
                  onClick={() => void downloadHtmlZip(commonExportOptions)}
                  className="rounded-lg border border-stone-200 px-2 py-1.5 font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  HTML Pack (.zip)
                </button>
                <button
                  type="button"
                  onClick={() => downloadMarkdownFile(title, effectiveContent)}
                  className="rounded-lg border border-stone-200 px-2 py-1.5 font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  Markdown (.md)
                </button>
                <button
                  type="button"
                  onClick={() => downloadTxt(title, effectiveContent)}
                  className="rounded-lg border border-stone-200 px-2 py-1.5 font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  Plain Text (.txt)
                </button>
              </div>
              <button
                type="button"
                onClick={handleExportJson}
                className="w-full rounded-lg border border-stone-200 px-2 py-1.5 font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
              >
                Export Structured AST (.json)
              </button>
            </div>
          </aside>

          {/* Live Document Preview */}
          <div className="print-only-document flex-1 overflow-y-auto bg-stone-100 p-6 md:p-10 dark:bg-stone-950">
            <div
              className={`print-paper mx-auto rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900 ${previewFontClass}`}
              style={{
                maxWidth: orientation === 'landscape' ? '1040px' : '780px',
                padding: `${marginMm * 1.4}px`,
                transform: `scale(${zoom})`,
                transformOrigin: 'top center',
              }}
            >
              <div className="mb-4 flex justify-between border-b border-stone-100 pb-2 text-[11px] text-stone-400 dark:border-stone-800">
                <span>{headerText}</span>
                <span>{paperSize} · {orientation} · {marginMm}mm</span>
              </div>

              <h1 className="mb-2 text-3xl font-bold text-stone-900 dark:text-stone-100">
                {title || 'Untitled Note'}
              </h1>

              {includeMetadata && (
                <p className="mb-5 text-xs text-stone-500">
                  By {author} · {new Date().toISOString().slice(0, 10)}
                </p>
              )}

              {includeToc && toc.length > 0 && (
                <div className="mb-6 rounded-xl border border-stone-200 bg-stone-50 p-4 dark:border-stone-800 dark:bg-stone-950/60">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Table of Contents
                  </div>
                  <ul className="space-y-1 text-xs text-stone-700 dark:text-stone-300">
                    {toc.map((entry, idx) => (
                      <li key={idx} style={{ paddingLeft: `${(entry.level - 1) * 12}px` }}>
                        • {entry.text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <MarkdownPreview content={effectiveContent} />

              <div className="mt-8 border-t border-stone-100 pt-3 text-center text-[11px] text-stone-400 dark:border-stone-800">
                {footerText}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
