import { db } from '@/database/db';
import type { DocumentBlockNode } from './documentAst';

export interface ExportValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    headings: number;
    tables: number;
    images: number;
    diagrams: number;
    codeBlocks: number;
    unresolvedImages: number;
  };
}

export async function validateExportDocument(
  ast: DocumentBlockNode[],
  diagramSvgs: Record<string, string> = {}
): Promise<ExportValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const stats = {
    headings: 0,
    tables: 0,
    images: 0,
    diagrams: 0,
    codeBlocks: 0,
    unresolvedImages: 0,
  };

  if (ast.length === 0) {
    errors.push('Document content is empty.');
  }

  for (const node of ast) {
    if (node.type === 'heading') stats.headings++;
    if (node.type === 'code') stats.codeBlocks++;
    if (node.type === 'table') {
      stats.tables++;
      if (node.rows.length === 0) {
        warnings.push('Table has headers with no data rows.');
      }
      if (node.headers.length > 6) {
        warnings.push(`Wide table detected (${node.headers.length} columns); Landscape orientation is recommended.`);
      }
    }
    if (node.type === 'diagram') {
      stats.diagrams++;
      if (!node.source.trim()) {
        warnings.push(`Empty ${node.diagramType} diagram block found.`);
      } else if (!diagramSvgs[node.source.trim()]) {
        warnings.push(
          `${node.diagramType.toUpperCase()} diagram has no cached SVG yet; render it in Preview before exporting to DOCX.`
        );
      }
    }
    if (node.type === 'image') {
      stats.images++;
      if (node.src.startsWith('attachment://')) {
        const id = node.src.replace('attachment://', '').trim();
        const found = await db.attachments.get(id);
        if (!found) {
          stats.unresolvedImages++;
          warnings.push(`Missing attachment image: ${node.alt || id}`);
        } else if (found.fileSize > 5 * 1024 * 1024) {
          warnings.push(`Large image (${(found.fileSize / (1024 * 1024)).toFixed(1)} MB): ${found.fileName}`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings: Array.from(new Set(warnings)),
    stats,
  };
}
