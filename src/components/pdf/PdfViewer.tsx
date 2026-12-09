import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { db } from '@/database/db';
import { renderPdfPageToCanvas } from '@/services/pdf/pdfImageExtractor';

interface PdfViewerProps {
  blob?: Blob;
  attachmentId?: string;
}

export function PdfViewer({ blob, attachmentId }: PdfViewerProps) {
  const [resolvedBlob, setResolvedBlob] = useState<Blob | null>(blob ?? null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [scale, setScale] = useState(1.25);
  const [searchQuery, setSearchQuery] = useState('');
  const [matchingPages, setMatchingPages] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfDocRef = useRef<Awaited<ReturnType<typeof import('pdfjs-dist')['getDocument']>['promise']> | null>(null);

  useEffect(() => {
    if (blob) {
      setResolvedBlob(blob);
      return;
    }
    if (!attachmentId) return;
    db.attachments.get(attachmentId).then((att) => {
      if (att?.blob instanceof Blob) {
        setResolvedBlob(att.blob);
      } else {
        setError('Original PDF attachment not found in IndexedDB.');
        setLoading(false);
      }
    });
  }, [blob, attachmentId]);

  useEffect(() => {
    if (!resolvedBlob) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function load() {
      const pdfjs = await import('pdfjs-dist');
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          'pdfjs-dist/build/pdf.worker.min.mjs',
          import.meta.url
        ).toString();
      }
      const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(resolvedBlob!);
      });
      const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      if (cancelled) {
        await doc.cleanup();
        return;
      }
      pdfDocRef.current = doc;
      setNumPages(doc.numPages);
      setPageNum(1);
      setLoading(false);
    }

    load().catch((err) => {
      if (!cancelled) {
        setError(err instanceof Error ? err.message : 'Failed to load PDF.');
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      if (pdfDocRef.current) {
        void pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
    };
  }, [resolvedBlob]);

  useEffect(() => {
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || pageNum < 1 || pageNum > numPages) return;

    let active = true;
    doc.getPage(pageNum).then((page) => {
      if (active) void renderPdfPageToCanvas(page, canvas, scale);
    });
    return () => {
      active = false;
    };
  }, [pageNum, numPages, scale, loading]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const doc = pdfDocRef.current;
    const q = searchQuery.trim().toLowerCase();
    if (!doc || !q) {
      setMatchingPages([]);
      return;
    }
    const found: number[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      const text = tc.items.map((it) => ('str' in it ? it.str : '')).join(' ').toLowerCase();
      if (text.includes(q)) found.push(p);
    }
    setMatchingPages(found);
    if (found.length > 0) setPageNum(found[0]);
  };

  const handlePrint = () => {
    if (!resolvedBlob || typeof URL === 'undefined' || !URL.createObjectURL) return;
    const url = URL.createObjectURL(resolvedBlob);
    const win = window.open(url, '_blank');
    if (win) {
      win.addEventListener('load', () => win.print());
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {error}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-stone-100 dark:border-stone-800 dark:bg-stone-950">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-3 py-2 text-xs dark:border-stone-800 dark:bg-stone-900">
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="rounded p-1 hover:bg-stone-100 disabled:opacity-40 dark:hover:bg-stone-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-1.5 font-medium">
            Page {pageNum} / {numPages || 1}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            aria-label="Next page"
            className="rounded p-1 hover:bg-stone-100 disabled:opacity-40 dark:hover:bg-stone-800"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search PDF..."
              className="w-32 rounded-md border border-stone-200 bg-stone-50 py-1 pl-6 pr-2 text-[11px] dark:border-stone-700 dark:bg-stone-800"
            />
          </div>
          {matchingPages.length > 0 && (
            <span className="text-[11px] text-amber-600">
              {matchingPages.length} pg
            </span>
          )}
        </form>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Zoom out PDF"
            onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.2).toFixed(2))))}
            className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1.25)}
            className="rounded px-1.5 py-0.5 text-[11px] hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            aria-label="Zoom in PDF"
            onClick={() => setScale((s) => Math.min(2.5, Number((s + 0.2).toFixed(2))))}
            className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Print original PDF"
            aria-label="Print original PDF"
            onClick={handlePrint}
            className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="flex flex-1 justify-center overflow-auto p-4">
        {loading ? (
          <div className="self-center text-xs text-stone-400">Rendering PDF...</div>
        ) : (
          <canvas
            ref={canvasRef}
            className="rounded shadow-md"
          />
        )}
      </div>
    </div>
  );
}
