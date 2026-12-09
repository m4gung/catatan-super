import { describe, expect, it } from 'vitest';
import {
  detectImportCategory,
  extractTextFromRtf,
  parseImportFile,
  sanitizeAndConvertHtmlToMarkdown,
  validateFileSignature,
  validateSafeZipPath,
} from '@/services/importCenterService';

describe('Phase 10: Universal Import Center', () => {
  it('detects supported file categories and programming languages', () => {
    expect(detectImportCategory('notes.md')).toEqual({ category: 'markdown' });
    expect(detectImportCategory('spec.pdf')).toEqual({ category: 'pdf' });
    expect(detectImportCategory('report.docx')).toEqual({ category: 'docx' });
    expect(detectImportCategory('flow.puml')).toEqual({ category: 'plantuml' });
    expect(detectImportCategory('graph.mmd')).toEqual({ category: 'mermaid' });
    expect(detectImportCategory('UserController.java')).toEqual({
      category: 'code',
      language: 'java',
    });
  });

  it('blocks ZIP path traversal and validates magic bytes', async () => {
    expect(validateSafeZipPath('../secret.txt')).toBe(false);
    expect(validateSafeZipPath('/etc/passwd')).toBe(false);
    expect(validateSafeZipPath('docs/readme.md')).toBe(true);

    const validPdf = new Blob(['%PDF-1.7\n'], { type: 'application/pdf' });
    const fakePdf = new Blob(['NOT A PDF'], { type: 'application/pdf' });
    expect(await validateFileSignature(validPdf, 'pdf', 'application/pdf')).toBe(true);
    expect(await validateFileSignature(fakePdf, 'pdf', 'application/pdf')).toBe(false);
  });

  it('sanitizes HTML and converts to Markdown, and extracts RTF text', async () => {
    const html = '<h1>Title</h1><script>alert(1)</script><p onclick="x()">Body</p>';
    const md = sanitizeAndConvertHtmlToMarkdown(html);
    expect(md).toContain('# Title');
    expect(md).toContain('Body');
    expect(md).not.toContain('alert');

    const rtf = '{\\rtf1\\ansi Hello\\par World}';
    expect(extractTextFromRtf(rtf)).toContain('Hello');
    expect(extractTextFromRtf(rtf)).toContain('World');

    const javaFile = new Blob(['public class A {}'], { type: 'text/plain' });
    const parsed = await parseImportFile(javaFile, 'A.java', 'text/plain');
    expect(parsed.suggestedTarget).toBe('snippet');
    expect(parsed.detectedLanguage).toBe('java');
  });
});
