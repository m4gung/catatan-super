import JSZip from 'jszip';
import TurndownService from 'turndown';
import { validateImageSignature } from '@/services/imageService';
import { titleFromFilename } from '@/services/markdownService';
import { analyzePdfDocument, type PdfAnalysisResult } from '@/services/pdf/pdfImportService';

export const MAX_IMPORT_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_ZIP_ENTRIES = 500;
export const MAX_ZIP_TOTAL_BYTES = 100 * 1024 * 1024; // 100 MB

export type ImportCategory =
  | 'markdown'
  | 'text'
  | 'html'
  | 'rtf'
  | 'pdf'
  | 'docx'
  | 'doc'
  | 'plantuml'
  | 'mermaid'
  | 'code'
  | 'image'
  | 'zip'
  | 'unsupported';

export type ImportTargetType = 'note' | 'attachment' | 'snippet' | 'diagram';
export type PdfImportMode = 'original-only' | 'editable-with-source' | 'both';

export interface ParsedImportItem {
  id: string;
  fileName: string;
  fileSize: number;
  category: ImportCategory;
  detectedLanguage?: string;
  suggestedTarget: ImportTargetType;
  selectedTarget: ImportTargetType;
  pdfMode?: PdfImportMode;
  pdfAnalysis?: PdfAnalysisResult;
  title: string;
  markdownContent: string;
  rawText?: string;
  blob: Blob;
  mimeType: string;
  needsOcr?: boolean;
  pageCount?: number;
  warning?: string;
  error?: string;
}

const CODE_EXT_TO_LANG: Record<string, string> = {
  json: 'json',
  xml: 'xml',
  yaml: 'yaml',
  yml: 'yaml',
  sql: 'sql',
  java: 'java',
  js: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  jsx: 'javascript',
  css: 'css',
  sh: 'bash',
  properties: 'properties',
};

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
});

export function validateSafeZipPath(entryName: string): boolean {
  if (!entryName || entryName.startsWith('/') || entryName.startsWith('\\')) return false;
  if (entryName.includes('..')) return false;
  if (entryName.includes('\0')) return false;
  return true;
}

export function detectImportCategory(fileName: string): {
  category: ImportCategory;
  language?: string;
} {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'md' || ext === 'markdown') return { category: 'markdown' };
  if (ext === 'txt') return { category: 'text' };
  if (ext === 'html' || ext === 'htm') return { category: 'html' };
  if (ext === 'rtf') return { category: 'rtf' };
  if (ext === 'pdf') return { category: 'pdf' };
  if (ext === 'docx') return { category: 'docx' };
  if (ext === 'doc') return { category: 'doc' };
  if (ext === 'puml' || ext === 'plantuml') return { category: 'plantuml' };
  if (ext === 'mmd') return { category: 'mermaid' };
  if (ext === 'zip') return { category: 'zip' };
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) return { category: 'image' };
  if (CODE_EXT_TO_LANG[ext]) {
    return { category: 'code', language: CODE_EXT_TO_LANG[ext] };
  }
  return { category: 'unsupported' };
}

export async function validateFileSignature(
  file: Blob,
  category: ImportCategory,
  mimeType: string
): Promise<boolean> {
  if (file.size === 0 || file.size > MAX_IMPORT_FILE_BYTES) return false;
  if (category === 'image') {
    return validateImageSignature(file, mimeType || 'image/png');
  }

  const slice = file.slice(0, 16);
  const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(slice);
  });
  const bytes = new Uint8Array(buf);

  if (category === 'pdf') {
    // %PDF
    return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  }
  if (category === 'docx' || category === 'zip') {
    // PK\x03\x04
    return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  }
  if (category === 'rtf') {
    const head = new TextDecoder().decode(bytes);
    return head.startsWith('{\\rtf');
  }
  return true;
}

export function sanitizeAndConvertHtmlToMarkdown(html: string): string {
  const sanitized = html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/javascript:/gi, '');
  return turndown.turndown(sanitized);
}

export function extractTextFromRtf(rtf: string): string {
  return rtf
    .replace(/\{\\(?:fonttbl|colortbl|stylesheet|info|pict|object|\*)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}/g, '')
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '\t')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_m, hex: string) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/\\[a-zA-Z]+-?\d*\s?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function readBlobAsText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

export async function processPdfBlob(blob: Blob): Promise<{
  markdown: string;
  pageCount: number;
  needsOcr: boolean;
}> {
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
      reader.readAsArrayBuffer(blob);
    })
  );

  const doc = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  let totalChars = 0;

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    totalChars += text.length;
    pages.push(`## Page ${p}\n\n${text || '*[No extractable text on this page]*'}`);
  }

  const needsOcr = totalChars < doc.numPages * 20;
  return {
    markdown: pages.join('\n\n'),
    pageCount: doc.numPages,
    needsOcr,
  };
}

export async function processDocxBlob(blob: Blob): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
  const result = await mammoth.convertToHtml({ arrayBuffer });
  return sanitizeAndConvertHtmlToMarkdown(result.value);
}

export async function runOptionalOcr(
  imageOrBlob: Blob,
  lang: 'eng' | 'ind' | 'eng+ind' = 'eng+ind'
): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(lang);
  try {
    const { data } = await worker.recognize(imageOrBlob);
    return data.text.trim();
  } finally {
    await worker.terminate();
  }
}

export async function expandZipEntries(
  zipBlob: Blob
): Promise<{ fileName: string; blob: Blob }[]> {
  const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(zipBlob);
  });
  const zip = await JSZip.loadAsync(buf);
  const entries = Object.values(zip.files).filter((f) => !f.dir);
  if (entries.length > MAX_ZIP_ENTRIES) {
    throw new Error(`ZIP archive exceeds maximum ${MAX_ZIP_ENTRIES} entries.`);
  }

  const results: { fileName: string; blob: Blob }[] = [];
  let totalBytes = 0;

  for (const entry of entries) {
    if (!validateSafeZipPath(entry.name)) {
      throw new Error(`Unsafe path detected in ZIP: ${entry.name}`);
    }
    const blob = await entry.async('blob');
    totalBytes += blob.size;
    if (totalBytes > MAX_ZIP_TOTAL_BYTES) {
      throw new Error('ZIP archive exceeds maximum uncompressed size limit (100 MB).');
    }
    const baseName = entry.name.split('/').pop() || entry.name;
    results.push({ fileName: baseName, blob });
  }

  return results;
}

export async function parseImportFile(
  file: Blob,
  fileName: string,
  mimeType: string
): Promise<ParsedImportItem> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const { category, language } = detectImportCategory(fileName);
  const title = titleFromFilename(fileName);

  if (category === 'unsupported') {
    return {
      id,
      fileName,
      fileSize: file.size,
      category,
      suggestedTarget: 'attachment',
      selectedTarget: 'attachment',
      title,
      markdownContent: '',
      blob: file,
      mimeType,
      error: `Unsupported file format: ${fileName}`,
    };
  }

  const validSig = await validateFileSignature(file, category, mimeType);
  if (!validSig) {
    return {
      id,
      fileName,
      fileSize: file.size,
      category,
      suggestedTarget: 'note',
      selectedTarget: 'note',
      title,
      markdownContent: '',
      blob: file,
      mimeType,
      error: `Invalid file signature or file exceeds ${MAX_IMPORT_FILE_BYTES / (1024 * 1024)} MB limit.`,
    };
  }

  try {
    if (category === 'markdown' || category === 'text') {
      const text = await readBlobAsText(file);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'note',
        selectedTarget: 'note',
        title,
        markdownContent: text,
        rawText: text,
        blob: file,
        mimeType,
      };
    }

    if (category === 'html') {
      const html = await readBlobAsText(file);
      const md = sanitizeAndConvertHtmlToMarkdown(html);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'note',
        selectedTarget: 'note',
        title,
        markdownContent: md,
        blob: file,
        mimeType,
      };
    }

    if (category === 'rtf') {
      const rtf = await readBlobAsText(file);
      const text = extractTextFromRtf(rtf);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'note',
        selectedTarget: 'note',
        title,
        markdownContent: text,
        blob: file,
        mimeType,
      };
    }

    if (category === 'docx') {
      const md = await processDocxBlob(file);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'note',
        selectedTarget: 'note',
        title,
        markdownContent: md,
        blob: file,
        mimeType,
      };
    }

    if (category === 'doc') {
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'attachment',
        selectedTarget: 'attachment',
        title,
        markdownContent: `Legacy .doc binary format detected for **${fileName}**. Please save as .docx for full Markdown conversion.`,
        blob: file,
        mimeType,
        warning: 'Legacy .doc binary format has limited browser support; convert to .docx for rich extraction.',
      };
    }

    if (category === 'pdf') {
      const pdfAnalysis = await analyzePdfDocument(file);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'note',
        selectedTarget: 'note',
        pdfMode: pdfAnalysis.needsOcr ? 'original-only' : 'editable-with-source',
        pdfAnalysis,
        title: pdfAnalysis.metadataTitle || title,
        markdownContent: pdfAnalysis.markdown,
        pageCount: pdfAnalysis.pageCount,
        needsOcr: pdfAnalysis.needsOcr,
        warning: pdfAnalysis.warnings[0],
        blob: file,
        mimeType: mimeType || 'application/pdf',
      };
    }

    if (category === 'plantuml' || category === 'mermaid') {
      const src = await readBlobAsText(file);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        suggestedTarget: 'diagram',
        selectedTarget: 'diagram',
        title,
        markdownContent: `\`\`\`${category}\n${src}\n\`\`\``,
        rawText: src,
        blob: file,
        mimeType,
      };
    }

    if (category === 'code') {
      const src = await readBlobAsText(file);
      return {
        id,
        fileName,
        fileSize: file.size,
        category,
        detectedLanguage: language,
        suggestedTarget: 'snippet',
        selectedTarget: 'snippet',
        title,
        markdownContent: `\`\`\`${language ?? 'text'}\n${src}\n\`\`\``,
        rawText: src,
        blob: file,
        mimeType,
      };
    }

    // image
    return {
      id,
      fileName,
      fileSize: file.size,
      category: 'image',
      suggestedTarget: 'attachment',
      selectedTarget: 'attachment',
      title,
      markdownContent: '',
      blob: file,
      mimeType: mimeType || 'image/png',
    };
  } catch (err) {
    return {
      id,
      fileName,
      fileSize: file.size,
      category,
      suggestedTarget: 'note',
      selectedTarget: 'note',
      title,
      markdownContent: '',
      blob: file,
      mimeType,
      error: err instanceof Error ? err.message : 'Failed to parse file.',
    };
  }
}
