import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import {
  extractTableOfContents,
  generateDocxBlob,
} from '@/services/documentExportService';
import { parseMarkdownToDocumentAst } from '@/services/export/documentAst';
import { validateExportDocument } from '@/services/export/exportValidator';
import { generatePortableHtml } from '@/services/export/htmlExportRenderer';
import { generateReadableTxt } from '@/services/export/txtExportRenderer';

describe('Phase 6 & Unified Export Engine', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('extracts Table of Contents headings outside fenced code blocks', () => {
    const md = `# Overview
## Architecture
\`\`\`bash
# ignored comment
\`\`\`
### Database Schema`;
    expect(extractTableOfContents(md)).toEqual([
      { level: 1, text: 'Overview' },
      { level: 2, text: 'Architecture' },
      { level: 3, text: 'Database Schema' },
    ]);
  });

  it('parses Markdown into unified AST with H1-H6, nested lists, tables, math, and images', () => {
    const md = `# Title
#### Sub-heading
- Parent
  - Child
1. First
| A | B |
| :--- | ---: |
| 1 | 2 |
$$E = mc^2$$
![Pic](attachment://missing-1 "width=300;align=center;caption=Diagram")
---`;
    const ast = parseMarkdownToDocumentAst(md);
    expect(ast.some((n) => n.type === 'heading' && n.level === 4)).toBe(true);
    expect(ast.some((n) => n.type === 'list' && n.items.length === 3)).toBe(true);
    expect(ast.some((n) => n.type === 'table' && n.alignments[1] === 'right')).toBe(true);
    expect(ast.some((n) => n.type === 'math')).toBe(true);
    expect(ast.some((n) => n.type === 'image' && n.align === 'center' && n.caption === 'Diagram')).toBe(true);
    expect(ast.some((n) => n.type === 'hr')).toBe(true);
  });

  it('validates missing attachments and wide tables without silently omitting content', async () => {
    const ast = parseMarkdownToDocumentAst(
      `![Missing](attachment://does-not-exist)\n\n| c1 | c2 | c3 | c4 | c5 | c6 | c7 |\n|---|---|---|---|---|---|---|\n| 1 | 2 | 3 | 4 | 5 | 6 | 7 |`
    );
    const report = await validateExportDocument(ast);
    expect(report.stats.unresolvedImages).toBe(1);
    expect(report.warnings.some((w) => w.includes('Missing attachment'))).toBe(true);
    expect(report.warnings.some((w) => w.includes('Wide table'))).toBe(true);
  });

  it('renders portable HTML, readable TXT, and editable DOCX from the same AST', async () => {
    const md = `# SuperNotes Spec
- [x] Offline IndexedDB
- [ ] Cloud Sync

| Key | Value |
| :--- | :--- |
| Engine | Dexie |

\`\`\`typescript
const ok = true;
\`\`\`
`;

    const ast = parseMarkdownToDocumentAst(md);
    const html = await generatePortableHtml(ast, {
      title: 'SuperNotes Spec',
      author: 'Agung',
      includeToc: true,
    });
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('SuperNotes Spec');
    expect(html).toContain('<table>');

    const txt = generateReadableTxt(ast, 'SuperNotes Spec');
    expect(txt).toContain('SUPERNOTES SPEC');
    expect(txt).toContain('[x] Offline IndexedDB');

    const blob = await generateDocxBlob({
      title: 'SuperNotes Spec',
      content: md,
      includeToc: true,
      includeMetadata: true,
    });
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.size).toBeGreaterThan(1000);
  });
});
