import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  CheckCircle2,
  FileUp,
  FolderInput,
  ScanText,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import {
  attachmentRepository,
  diagramRepository,
  noteRepository,
  projectRepository,
  snippetRepository,
} from '@/database/repositories';
import {
  detectImportCategory,
  expandZipEntries,
  parseImportFile,
  runOptionalOcr,
  type ImportTargetType,
  type ParsedImportItem,
  type PdfImportMode,
} from '@/services/importCenterService';
import { PdfViewer } from '@/components/pdf/PdfViewer';
import { renderPdfPageToCanvas } from '@/services/pdf/pdfImageExtractor';
import { isTauriRuntime, readTauriDroppedFiles } from '@/services/platformFileService';
import { useAppStore } from '@/stores/useAppStore';

export function ImportCenterModal({ onClose }: { onClose: () => void }) {
  const { setActiveSection, setSelectedNoteId } = useAppStore();
  const folders = useLiveQuery(() => db.folders.orderBy('sortOrder').toArray(), []) ?? [];
  const projects = useLiveQuery(() => projectRepository.getAll(), []) ?? [];

  const [items, setItems] = useState<ParsedImportItem[]>([]);
  const [selectedPreviewId, setSelectedPreviewId] = useState<string | null>(null);
  const [folderId, setFolderId] = useState<string>('');
  const [projectId, setProjectId] = useState<string>('');
  const [tagsText, setTagsText] = useState('');
  const [ocrLang, setOcrLang] = useState<'eng+ind' | 'ind' | 'eng'>('eng+ind');
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [ocrRunningId, setOcrRunningId] = useState<string | null>(null);
  const [pdfPreviewTab, setPdfPreviewTab] = useState<'converted' | 'original' | 'compare'>('compare');
  const [isDragOver, setIsDragOver] = useState(false);
  const [report, setReport] = useState<{ imported: number; failed: number; duplicates: number } | null>(null);

  const cancelledRef = useRef(false);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    async (fileList: FileList | File[] | null) => {
      if (!fileList || fileList.length === 0) return;
      setIsParsing(true);
      setReport(null);
      const parsed: ParsedImportItem[] = [];

      for (const file of Array.from(fileList)) {
        const { category } = detectImportCategory(file.name);
        if (category === 'zip') {
          try {
            const entries = await expandZipEntries(file);
            for (const entry of entries) {
              parsed.push(await parseImportFile(entry.blob, entry.fileName, entry.blob.type));
            }
          } catch (err) {
            parsed.push({
              id: `${Date.now()}-zip-err`,
              fileName: file.name,
              fileSize: file.size,
              category: 'zip',
              suggestedTarget: 'note',
              selectedTarget: 'note',
              title: file.name,
              markdownContent: '',
              blob: file,
              mimeType: file.type,
              error: err instanceof Error ? err.message : 'Failed to extract ZIP.',
            });
          }
        } else {
          parsed.push(await parseImportFile(file, file.name, file.type));
        }
      }

      setItems((prev) => [...prev, ...parsed]);
      setSelectedPreviewId((prevId) => prevId ?? parsed[0]?.id ?? null);
      setIsParsing(false);
    },
    []
  );

  // Handle native OS file drops from Finder/Explorer inside Tauri Desktop
  useEffect(() => {
    if (!isTauriRuntime()) return;
    let unlisten: (() => void) | undefined;

    void (async () => {
      const { getCurrentWebview } = await import('@tauri-apps/api/webview');
      unlisten = await getCurrentWebview().onDragDropEvent((event) => {
        if (event.payload.type === 'enter' || event.payload.type === 'over') {
          setIsDragOver(true);
        } else if (event.payload.type === 'leave') {
          setIsDragOver(false);
        } else if (event.payload.type === 'drop') {
          setIsDragOver(false);
          void readTauriDroppedFiles(event.payload.paths).then((files) => {
            if (files.length > 0) void handleFiles(files);
          });
        }
      });
    })();

    return () => {
      unlisten?.();
    };
  }, [handleFiles]);

  const handleRunOcr = async (item: ParsedImportItem) => {
    setOcrRunningId(item.id);
    try {
      let text = '';
      if (item.category === 'pdf') {
        const pdfjs = await import('pdfjs-dist');
        const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(item.blob);
        });
        const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
        const ocrPages: string[] = [];
        const maxPages = Math.min(doc.numPages, 15);
        for (let p = 1; p <= maxPages; p++) {
          const page = await doc.getPage(p);
          const canvas = document.createElement('canvas');
          await renderPdfPageToCanvas(page, canvas, 1.5);
          const pageBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob((b) => resolve(b), 'image/png')
          );
          if (pageBlob) {
            const pageText = await runOptionalOcr(pageBlob, ocrLang);
            ocrPages.push(`### Page ${p} (OCR)\n\n${pageText || '*[No text detected]*'}`);
          }
        }
        await doc.cleanup();
        text = ocrPages.join('\n\n');
      } else {
        text = await runOptionalOcr(item.blob, ocrLang);
      }

      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id
            ? {
                ...it,
                markdownContent: text
                  ? `${it.markdownContent ? `${it.markdownContent}\n\n---\n## OCR Extracted Text\n\n` : ''}${text}`
                  : it.markdownContent,
                selectedTarget: 'note',
                pdfMode: it.category === 'pdf' ? 'editable-with-source' : it.pdfMode,
                needsOcr: false,
                warning: text ? 'OCR completed. Review extracted text before importing.' : 'No text detected by OCR.',
              }
            : it
        )
      );
    } catch (err) {
      setItems((prev) =>
        prev.map((it) =>
          it.id === item.id
            ? { ...it, warning: err instanceof Error ? err.message : 'OCR failed' }
            : it
        )
      );
    } finally {
      setOcrRunningId(null);
    }
  };

  const handleConfirmImport = async () => {
    cancelledRef.current = false;
    setIsImporting(true);

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim().replace(/^#/, '').toLowerCase())
      .filter(Boolean);

    const existingTitles = new Set(
      (await noteRepository.getAllActive()).map((n) => n.title.trim().toLowerCase())
    );

    let imported = 0;
    let failed = 0;
    let duplicates = 0;
    let lastNoteId: string | null = null;

    for (const item of items) {
      if (cancelledRef.current) break;
      if (item.error) {
        failed++;
        continue;
      }

      try {
        if (item.category === 'pdf' && item.selectedTarget === 'note') {
          const pdfAttId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          await db.attachments.add({
            id: pdfAttId,
            noteId: null,
            projectId: projectId || null,
            fileName: item.fileName,
            mimeType: 'application/pdf',
            fileSize: item.fileSize,
            blob: item.blob,
            checksum: `pdf-${item.fileSize}`,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });

          const mode = item.pdfMode ?? 'editable-with-source';
          const sourceLink = `[Open Original PDF (${item.fileName})](pdf-attachment://${pdfAttId})`;

          if (mode === 'original-only') {
            const created = await noteRepository.create({
              title: item.title,
              content: `# ${item.title}\n\n${sourceLink}\n\n> Preserved original PDF (${item.pageCount ?? 1} page(s)). Click above to open full PDF viewer.`,
              format: 'technical-doc',
              folderId: folderId || null,
              projectId: projectId || null,
              tags: [...parsedTags, 'pdf'],
            });
            await db.attachments.update(pdfAttId, { noteId: created.id });
            lastNoteId = created.id;
            imported++;
          } else {
            // Save extracted PDF images as attachments and append references
            const imageRefs: string[] = [];
            for (const img of item.pdfAnalysis?.extractedImages ?? []) {
              const savedImg = await attachmentRepository.saveImageFile(img.blob, {
                fileName: img.fileName,
                mimeType: 'image/png',
                projectId: projectId || null,
              });
              imageRefs.push(`![Page ${img.pageNum} Image](attachment://${savedImg.id})`);
            }

            const qualityNotice = item.pdfAnalysis
              ? `> **PDF Conversion Quality:** \`${item.pdfAnalysis.quality.toUpperCase()}\` · ${item.pdfAnalysis.pageCount} page(s) · ${item.pdfAnalysis.tableCount} table(s) · ${item.pdfAnalysis.imageCount} image(s)\n> ${sourceLink}\n\n`
              : `${sourceLink}\n\n`;

            const imagesSection =
              imageRefs.length > 0 ? `\n\n## Extracted Images\n\n${imageRefs.join('\n\n')}` : '';

            const created = await noteRepository.create({
              title: item.title,
              content: `${qualityNotice}${item.markdownContent}${imagesSection}`,
              format: 'markdown',
              folderId: folderId || null,
              projectId: projectId || null,
              tags: [...parsedTags, 'pdf'],
            });
            await db.attachments.update(pdfAttId, { noteId: created.id });
            if (mode === 'both') {
              await noteRepository.create({
                title: `${item.title} (Original PDF)`,
                content: `# ${item.title}\n\n${sourceLink}`,
                format: 'technical-doc',
                folderId: folderId || null,
                projectId: projectId || null,
                tags: [...parsedTags, 'pdf'],
              });
            }
            lastNoteId = created.id;
            imported++;
          }
          continue;
        }

        if (item.selectedTarget === 'attachment') {
          if (item.category === 'image') {
            await attachmentRepository.saveImageFile(item.blob, {
              fileName: item.fileName,
              mimeType: item.mimeType,
              projectId: projectId || null,
            });
          } else {
            await db.attachments.add({
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              noteId: null,
              projectId: projectId || null,
              fileName: item.fileName,
              mimeType: item.mimeType || 'application/octet-stream',
              fileSize: item.fileSize,
              blob: item.blob,
              checksum: `size-${item.fileSize}`,
              createdAt: Date.now(),
              updatedAt: Date.now(),
            });
          }
          imported++;
        } else if (item.selectedTarget === 'snippet') {
          await snippetRepository.create({
            title: item.title,
            language: item.detectedLanguage || 'text',
            code: item.rawText ?? item.markdownContent,
            tags: parsedTags,
            projectId: projectId || null,
          });
          imported++;
        } else if (item.selectedTarget === 'diagram') {
          const type = item.category === 'plantuml' ? 'plantuml' : 'mermaid';
          await diagramRepository.saveDiagram({
            title: item.title,
            type,
            source: item.rawText ?? item.markdownContent,
            cachedSvg: null,
          });
          imported++;
        } else {
          if (existingTitles.has(item.title.trim().toLowerCase())) {
            duplicates++;
          }
          const created = await noteRepository.create({
            title: item.title,
            content: item.markdownContent,
            format: 'markdown',
            folderId: folderId || null,
            projectId: projectId || null,
            tags: parsedTags,
          });
          lastNoteId = created.id;
          imported++;
        }
      } catch {
        failed++;
      }
    }

    setIsImporting(false);
    setReport({ imported, failed, duplicates });
    if (lastNoteId) {
      setActiveSection('all');
      setSelectedNoteId(lastNoteId);
    }
  };

  const previewItem = items.find((it) => it.id === selectedPreviewId) ?? items[0] ?? null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="Universal Import Center"
        className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <FileUp className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              Universal Import Center
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close import center"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Left Queue & Dropzone */}
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setIsDragOver(false);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              void handleFiles(e.dataTransfer.files);
            }}
            className={`flex w-80 flex-col border-r border-stone-200 p-4 transition-colors dark:border-stone-800 ${
              isDragOver ? 'bg-amber-500/10 ring-2 ring-inset ring-amber-500' : ''
            }`}
          >
            <div
              className={`rounded-xl border-2 border-dashed p-4 text-center text-xs transition-colors ${
                isDragOver
                  ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-500/15'
                  : 'border-stone-300 bg-stone-50/70 dark:border-stone-700 dark:bg-stone-950/50'
              }`}
            >
              <p className="font-medium text-stone-700 dark:text-stone-200">
                Drop files or ZIP here
              </p>
              <p className="mt-1 text-[11px] text-stone-400">
                MD, PDF, DOCX, HTML, RTF, TXT, PUML, MMD, Code, Images, ZIP
              </p>
              <div className="mt-3 flex justify-center gap-2">
                <label className="cursor-pointer rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-white hover:bg-amber-600">
                  Select Files
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => folderInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 px-2.5 py-1.5 font-medium dark:border-stone-700"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  Folder
                </button>
                <input
                  ref={folderInputRef}
                  type="file"
                  webkitdirectory=""
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {isParsing && (
              <p className="mt-2 text-center text-xs text-amber-600">Parsing files...</p>
            )}

            <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedPreviewId(item.id)}
                  className={`w-full rounded-lg border p-2.5 text-left text-xs ${
                    previewItem?.id === item.id
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-stone-200 hover:bg-stone-50 dark:border-stone-800 dark:hover:bg-stone-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{item.fileName}</span>
                    <span className="rounded bg-stone-200/70 px-1.5 py-0.5 text-[10px] uppercase dark:bg-stone-800">
                      {item.category}
                    </span>
                  </div>
                  {item.error && (
                    <div className="mt-1 text-[11px] text-red-600">{item.error}</div>
                  )}
                  {item.warning && !item.error && (
                    <div className="mt-1 text-[11px] text-amber-600">{item.warning}</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Right Preview & Assignment */}
          <div className="flex flex-1 flex-col overflow-hidden p-5">
            {previewItem ? (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-3 text-xs dark:border-stone-800">
                  <div>
                    <h3 className="text-sm font-bold">{previewItem.title}</h3>
                    <p className="text-stone-400">
                      {(previewItem.fileSize / 1024).toFixed(1)} KB
                      {previewItem.pageCount ? ` · ${previewItem.pageCount} page(s)` : ''}
                      {previewItem.pdfAnalysis
                        ? ` · ${previewItem.pdfAnalysis.tableCount} table(s) · ${previewItem.pdfAnalysis.imageCount} image(s) · Quality: ${previewItem.pdfAnalysis.quality.toUpperCase()}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {previewItem.category === 'pdf' && previewItem.selectedTarget === 'note' && (
                      <select
                        aria-label="PDF import mode"
                        value={previewItem.pdfMode ?? 'editable-with-source'}
                        onChange={(e) => {
                          const mode = e.target.value as PdfImportMode;
                          setItems((prev) =>
                            prev.map((it) =>
                              it.id === previewItem.id ? { ...it, pdfMode: mode } : it
                            )
                          );
                        }}
                        className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 font-medium text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
                      >
                        <option value="editable-with-source">Editable Note + Retain Original PDF</option>
                        <option value="original-only">Original PDF Only (Exact Layout)</option>
                        <option value="both">Save Both (Original + Editable)</option>
                      </select>
                    )}
                    {(previewItem.needsOcr || previewItem.category === 'image') && (
                      <div className="flex items-center gap-1">
                        <select
                          aria-label="OCR language"
                          value={ocrLang}
                          onChange={(e) => setOcrLang(e.target.value as 'eng+ind' | 'ind' | 'eng')}
                          className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 dark:border-stone-700 dark:bg-stone-800"
                        >
                          <option value="eng+ind">EN + ID</option>
                          <option value="ind">Indonesian</option>
                          <option value="eng">English</option>
                        </select>
                        <button
                          type="button"
                          disabled={ocrRunningId === previewItem.id}
                          onClick={() => void handleRunOcr(previewItem)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-700 hover:bg-amber-500/25 dark:text-amber-300"
                        >
                          <ScanText className="h-3.5 w-3.5" />
                          {ocrRunningId === previewItem.id ? 'Running OCR...' : 'Run OCR'}
                        </button>
                      </div>
                    )}

                    <select
                      aria-label="Import target"
                      value={previewItem.selectedTarget}
                      onChange={(e) => {
                        const val = e.target.value as ImportTargetType;
                        setItems((prev) =>
                          prev.map((it) =>
                            it.id === previewItem.id ? { ...it, selectedTarget: val } : it
                          )
                        );
                      }}
                      className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 dark:border-stone-700 dark:bg-stone-800"
                    >
                      <option value="note">Import as Editable Note</option>
                      <option value="attachment">Import as Attachment</option>
                      <option value="snippet">Import as Code Snippet</option>
                      <option value="diagram">Import as Diagram</option>
                    </select>
                  </div>
                </div>

                {previewItem.category === 'pdf' && !previewItem.error ? (
                  <div className="flex flex-1 flex-col overflow-hidden">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <div className="flex gap-1 rounded-lg border border-stone-200 bg-stone-100 p-0.5 dark:border-stone-800 dark:bg-stone-950">
                        {(
                          [
                            { id: 'compare', label: 'Compare Side-by-Side' },
                            { id: 'original', label: 'Original PDF' },
                            { id: 'converted', label: 'Converted Markdown' },
                          ] as const
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setPdfPreviewTab(t.id)}
                            className={`rounded-md px-2.5 py-1 font-medium ${
                              pdfPreviewTab === t.id
                                ? 'bg-white text-amber-600 shadow-xs dark:bg-stone-800 dark:text-amber-400'
                                : 'text-stone-500'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      {previewItem.pdfAnalysis && previewItem.pdfAnalysis.warnings.length > 0 && (
                        <span className="text-[11px] text-amber-600">
                          {previewItem.pdfAnalysis.warnings[0]}
                        </span>
                      )}
                    </div>

                    <div
                      className={`grid flex-1 gap-3 overflow-hidden ${
                        pdfPreviewTab === 'compare' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                      }`}
                    >
                      {(pdfPreviewTab === 'original' || pdfPreviewTab === 'compare') && (
                        <div className="h-full overflow-hidden">
                          <PdfViewer blob={previewItem.blob} />
                        </div>
                      )}
                      {(pdfPreviewTab === 'converted' || pdfPreviewTab === 'compare') && (
                        <pre className="h-full overflow-y-auto whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-4 font-mono text-xs text-stone-800 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-200">
                          {previewItem.markdownContent}
                        </pre>
                      )}
                    </div>
                  </div>
                ) : (
                  <pre className="flex-1 overflow-y-auto whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-4 font-mono text-xs text-stone-800 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-200">
                    {previewItem.error
                      ? previewItem.error
                      : previewItem.markdownContent || `[Binary ${previewItem.category} file ready to import]`}
                  </pre>
                )}
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center text-center text-sm text-stone-400">
                Select or drop files on the left to preview and import them locally.
              </div>
            )}

            {/* Destination & Confirm Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3 text-xs dark:border-stone-800">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Destination folder"
                  value={folderId}
                  onChange={(e) => setFolderId(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
                >
                  <option value="">Quick Notes (No Folder)</option>
                  {folders.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Destination project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
                >
                  <option value="">No Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Tags (comma separated)"
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 dark:border-stone-700 dark:bg-stone-800"
                />
              </div>

              <div className="flex items-center gap-2">
                {report && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Imported {report.imported}
                    {report.duplicates > 0 ? ` (${report.duplicates} duplicate titles)` : ''}
                    {report.failed > 0 ? `, ${report.failed} failed` : ''}
                  </span>
                )}
                {isImporting && (
                  <button
                    type="button"
                    onClick={() => {
                      cancelledRef.current = true;
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 font-medium text-red-600"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  disabled={items.length === 0 || isImporting}
                  onClick={() => void handleConfirmImport()}
                  className="rounded-lg bg-amber-500 px-4 py-1.5 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                >
                  {isImporting ? 'Importing...' : `Import ${items.length} File(s)`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
