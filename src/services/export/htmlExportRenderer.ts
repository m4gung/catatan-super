import JSZip from 'jszip';
import { db } from '@/database/db';
import { sanitizeFilename } from '@/services/diagramExportService';
import { sanitizeSvgContent } from '@/services/imageService';
import { tryFormatJson } from '@/services/jsonFormatService';
import type { DocumentBlockNode, InlineRunNode } from './documentAst';

export interface HtmlExportOptions {
  title: string;
  author?: string;
  createdAt?: string;
  includeToc?: boolean;
  includeDiagrams?: boolean;
  includeAttachments?: boolean;
  diagramSvgs?: Record<string, string>;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderRunsHtml(runs: InlineRunNode[]): string {
  return runs
    .map((r) => {
      if (r.type === 'bold') return `<strong>${escapeHtml(r.value)}</strong>`;
      if (r.type === 'italic') return `<em>${escapeHtml(r.value)}</em>`;
      if (r.type === 'strike') return `<del>${escapeHtml(r.value)}</del>`;
      if (r.type === 'code') return `<code>${escapeHtml(r.value)}</code>`;
      if (r.type === 'link') {
        const safeUrl = /^https?:|^mailto:|^#/i.test(r.url) ? r.url : '#';
        return `<a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.text)}</a>`;
      }
      return escapeHtml(r.value);
    })
    .join('');
}

async function blobToDataUri(blob: unknown, mimeType: string): Promise<string | null> {
  let bytes: Uint8Array;
  if (blob instanceof Blob) {
    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    bytes = new Uint8Array(buf);
  } else if (blob instanceof ArrayBuffer) {
    bytes = new Uint8Array(blob);
  } else if (ArrayBuffer.isView(blob)) {
    bytes = new Uint8Array(blob.buffer, blob.byteOffset, blob.byteLength);
  } else {
    return null;
  }

  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `data:${mimeType};base64,${btoa(binary)}`;
}

const PRINT_CSS = `
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif; color: #1c1917; max-width: 840px; margin: 2rem auto; padding: 0 1.5rem; line-height: 1.7; }
  h1, h2, h3, h4, h5, h6 { color: #0c0a09; margin-top: 1.6em; margin-bottom: 0.5em; break-after: avoid; }
  h1 { border-bottom: 2px solid #f59e0b; padding-bottom: 0.35rem; }
  table { width: 100%; border-collapse: collapse; margin: 1.25rem 0; break-inside: avoid; }
  th, td { border: 1px solid #d6d3d1; padding: 0.5rem 0.75rem; text-align: left; overflow-wrap: anywhere; }
  th { background: #fef3c7; font-weight: 600; }
  pre { background: #1c1917; color: #f5f5f4; padding: 0.9rem 1rem; border-radius: 0.5rem; white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; line-height: 1.5; font-size: 0.85rem; tab-size: 2; }
  pre code { white-space: inherit; word-break: inherit; overflow-wrap: inherit; }
  code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; overflow-wrap: anywhere; }
  blockquote { border-left: 4px solid #f59e0b; background: #fffbeb; padding: 0.5rem 1rem; margin: 1rem 0; font-style: italic; }
  figure { margin: 1.25rem 0; }
  img { max-width: 100%; height: auto; border-radius: 0.5rem; }
  .diagram { margin: 1.25rem 0; text-align: center; break-inside: avoid; }
  .page-break { page-break-before: always; }
  @media print { body { margin: 0; padding: 18px 22px; max-width: none; } }
`;

export async function generatePortableHtml(
  ast: DocumentBlockNode[],
  options: HtmlExportOptions,
  packagedAttachments?: Map<string, string>
): Promise<string> {
  const {
    title,
    author,
    createdAt,
    includeToc = false,
    includeDiagrams = true,
    includeAttachments = true,
    diagramSvgs = {},
  } = options;

  const parts: string[] = [];

  if (includeToc) {
    const headings = ast.filter((n): n is Extract<DocumentBlockNode, { type: 'heading' }> => n.type === 'heading' && n.level <= 3);
    if (headings.length > 0) {
      parts.push('<nav class="toc"><h2>Table of Contents</h2><ul>');
      for (const h of headings) {
        parts.push(`<li style="margin-left:${(h.level - 1) * 16}px">${escapeHtml(h.text)}</li>`);
      }
      parts.push('</ul></nav><hr/>');
    }
  }

  for (const node of ast) {
    if (node.type === 'heading') {
      parts.push(`<h${node.level}>${renderRunsHtml(node.runs)}</h${node.level}>`);
    } else if (node.type === 'paragraph') {
      parts.push(`<p>${renderRunsHtml(node.runs)}</p>`);
    } else if (node.type === 'hr') {
      parts.push('<hr/>');
    } else if (node.type === 'pageBreak') {
      parts.push('<div class="page-break"></div>');
    } else if (node.type === 'blockquote') {
      parts.push(`<blockquote>${renderRunsHtml(node.runs)}</blockquote>`);
    } else if (node.type === 'math') {
      parts.push(`<pre class="math">${escapeHtml(node.expression)}</pre>`);
    } else if (node.type === 'code') {
      const lang = node.language.trim().toLowerCase();
      const shouldPrettyJson = !lang || lang === 'json' || lang === 'jsonc';
      const formattedCode = shouldPrettyJson ? (tryFormatJson(node.code) ?? node.code) : node.code;
      const outLang = lang || (formattedCode !== node.code ? 'json' : '');
      parts.push(`<pre><code class="language-${escapeHtml(outLang)}">${escapeHtml(formattedCode)}</code></pre>`);
    } else if (node.type === 'list') {
      const isOrdered = node.items[0]?.ordered;
      const tag = isOrdered ? 'ol' : 'ul';
      parts.push(`<${tag}>`);
      for (const item of node.items) {
        const prefix = item.checked !== undefined ? (item.checked ? '☑ ' : '☐ ') : '';
        parts.push(
          `<li style="margin-left:${item.level * 16}px">${prefix}${renderRunsHtml(item.runs)}</li>`
        );
      }
      parts.push(`</${tag}>`);
    } else if (node.type === 'table') {
      parts.push('<table><thead><tr>');
      node.headers.forEach((h, idx) => {
        const align = node.alignments[idx] ?? 'left';
        parts.push(`<th style="text-align:${align}">${escapeHtml(h)}</th>`);
      });
      parts.push('</tr></thead><tbody>');
      for (const row of node.rows) {
        parts.push('<tr>');
        row.forEach((cell, idx) => {
          const align = node.alignments[idx] ?? 'left';
          parts.push(`<td style="text-align:${align}">${escapeHtml(cell)}</td>`);
        });
        parts.push('</tr>');
      }
      parts.push('</tbody></table>');
    } else if (node.type === 'diagram') {
      if (!includeDiagrams) continue;
      const svg = diagramSvgs[node.source.trim()];
      if (svg) {
        parts.push(`<div class="diagram">${sanitizeSvgContent(svg)}</div>`);
      } else {
        parts.push(`<pre><code class="language-${escapeHtml(node.diagramType)}">${escapeHtml(node.source)}</code></pre>`);
      }
    } else if (node.type === 'image') {
      if (!includeAttachments) continue;
      let resolvedSrc = node.src;
      if (node.src.startsWith('attachment://')) {
        const id = node.src.replace('attachment://', '').trim();
        const att = await db.attachments.get(id);
        if (att) {
          if (packagedAttachments) {
            const relPath = `attachments/${att.id.slice(0, 8)}-${sanitizeFilename(att.fileName)}`;
            packagedAttachments.set(id, relPath);
            resolvedSrc = relPath;
          } else {
            resolvedSrc = (await blobToDataUri(att.blob, att.mimeType)) ?? node.src;
          }
        }
      }
      const widthAttr = node.width ? ` style="width:${node.width}px"` : '';
      const figStyle = ` style="text-align:${node.align}"`;
      parts.push(
        `<figure${figStyle}><img src="${escapeHtml(resolvedSrc)}" alt="${escapeHtml(node.alt)}"${widthAttr}/>${
          node.caption ? `<figcaption>${escapeHtml(node.caption)}</figcaption>` : ''
        }</figure>`
      );
    }
  }

  const metaLine = [author ? `Author: ${escapeHtml(author)}` : '', createdAt ? `Date: ${escapeHtml(createdAt)}` : '']
    .filter(Boolean)
    .join(' · ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title || 'SuperNotes Document')}</title>
  <style>${PRINT_CSS}</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(title || 'Untitled Note')}</h1>
    ${metaLine ? `<p style="color:#78716c;font-size:0.875rem">${metaLine}</p>` : ''}
  </header>
  <main>
    ${parts.join('\n    ')}
  </main>
</body>
</html>`;
}

export async function generateHtmlZipPackage(
  ast: DocumentBlockNode[],
  options: HtmlExportOptions
): Promise<Blob> {
  const packaged = new Map<string, string>();
  const html = await generatePortableHtml(ast, options, packaged);
  const zip = new JSZip();
  zip.file('index.html', html);

  for (const [attId, relPath] of packaged.entries()) {
    const att = await db.attachments.get(attId);
    if (att?.blob) {
      const raw = att.blob as unknown;
      if (raw instanceof Blob) {
        const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(raw);
        });
        zip.file(relPath, buf);
      } else if (raw instanceof ArrayBuffer || ArrayBuffer.isView(raw)) {
        zip.file(relPath, raw as ArrayBuffer);
      }
    }
  }

  return zip.generateAsync({ type: 'blob' });
}
