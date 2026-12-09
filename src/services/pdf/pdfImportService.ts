import {
  computeBodyFontSize,
  groupItemsIntoLines,
  splitIntoColumns,
  type PdfLine,
  type RawPdfTextItem,
} from './pdfLayoutAnalyzer';
import { reconstructPageBlocks } from './pdfTableDetector';
import { extractPageImages, type ExtractedPdfImage } from './pdfImageExtractor';

export type PdfConversionQuality = 'high' | 'medium' | 'low';

export interface PdfAnalysisResult {
  pageCount: number;
  totalChars: number;
  tableCount: number;
  imageCount: number;
  needsOcr: boolean;
  quality: PdfConversionQuality;
  warnings: string[];
  markdown: string;
  extractedImages: ExtractedPdfImage[];
  metadataTitle?: string;
}

export interface AnalyzePdfOptions {
  signal?: AbortSignal;
  onProgress?: (currentPage: number, totalPages: number) => void;
}

export async function analyzePdfDocument(
  pdfBlob: Blob,
  options: AnalyzePdfOptions = {}
): Promise<PdfAnalysisResult> {
  const pdfjs = await import('pdfjs-dist');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
  }

  const data = new Uint8Array(
    await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(pdfBlob);
    })
  );

  let doc;
  try {
    doc = await pdfjs.getDocument({ data }).promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password/i.test(msg)) {
      throw new Error('This PDF is password-protected and cannot be parsed without unlocking.');
    }
    throw new Error(`Failed to open PDF: ${msg}`);
  }

  try {
    let metadataTitle: string | undefined;
    try {
      const meta = await doc.getMetadata();
      const info = meta?.info as { Title?: string } | undefined;
      if (info?.Title?.trim()) metadataTitle = info.Title.trim();
    } catch {
      // ignore metadata read errors
    }

    const pageLinesList: { pageNum: number; lines: PdfLine[] }[] = [];
    const allLines: PdfLine[] = [];
    const extractedImages: ExtractedPdfImage[] = [];
    let totalChars = 0;

    for (let p = 1; p <= doc.numPages; p++) {
      if (options.signal?.aborted) {
        throw new Error('PDF import cancelled by user.');
      }
      options.onProgress?.(p, doc.numPages);

      const page = await doc.getPage(p);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      const rawItems: RawPdfTextItem[] = textContent.items
        .filter((it): it is Extract<typeof it, { str: string }> => 'str' in it)
        .map((it) => ({
          str: it.str,
          x: it.transform[4] ?? 0,
          y: it.transform[5] ?? 0,
          width: it.width ?? 0,
          height: it.height ?? 11,
          fontName: it.fontName,
        }));

      const columns = splitIntoColumns(rawItems, viewport.width);
      const pageLines = columns.flatMap((col) => groupItemsIntoLines(col));
      pageLinesList.push({ pageNum: p, lines: pageLines });
      allLines.push(...pageLines);
      totalChars += pageLines.reduce((acc, l) => acc + l.text.length, 0);

      const pageImages = await extractPageImages(page, p);
      extractedImages.push(...pageImages);
    }

    const bodyFontSize = computeBodyFontSize(allLines);
    const pageSections: string[] = [];
    const warnings = new Set<string>();
    let tableCount = 0;

    for (const { pageNum, lines } of pageSections.length >= 0 ? pageLinesList : []) {
      const res = reconstructPageBlocks(lines, bodyFontSize);
      tableCount += res.tableCount;
      for (const w of res.warnings) warnings.add(w);

      const body = res.markdownBlocks.join('\n\n');
      pageSections.push(
        `## Page ${pageNum}\n\n${body || '*[No extractable text detected on this page]*'}`
      );
    }

    const needsOcr = totalChars < doc.numPages * 25;
    if (needsOcr) {
      warnings.add('Low selectable text detected — this PDF may be scanned. Run optional OCR or use Original PDF Mode.');
    }

    const quality: PdfConversionQuality = needsOcr
      ? 'low'
      : warnings.size > 0
        ? 'medium'
        : 'high';

    return {
      pageCount: doc.numPages,
      totalChars,
      tableCount,
      imageCount: extractedImages.length,
      needsOcr,
      quality,
      warnings: Array.from(warnings),
      markdown: pageSections.join('\n\n---\n\n'),
      extractedImages,
      metadataTitle,
    };
  } finally {
    await doc.cleanup();
  }
}
