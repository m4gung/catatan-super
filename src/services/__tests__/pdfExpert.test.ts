import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { folderRepository } from '@/database/repositories';
import {
  computeBodyFontSize,
  groupItemsIntoLines,
  splitIntoColumns,
  type RawPdfTextItem,
} from '@/services/pdf/pdfLayoutAnalyzer';
import { reconstructPageBlocks } from '@/services/pdf/pdfTableDetector';

describe('Expert PDF Layout & Folder Drag-Drop', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('reconstructs headings and GFM tables from PDF coordinates', () => {
    const items: RawPdfTextItem[] = [
      { str: 'Quarterly Report', x: 50, y: 760, width: 150, height: 22, fontName: 'Helvetica-Bold' },
      { str: 'Metric', x: 50, y: 700, width: 45, height: 11, fontName: 'Helvetica-Bold' },
      { str: 'Value', x: 220, y: 700, width: 40, height: 11, fontName: 'Helvetica-Bold' },
      { str: 'Revenue', x: 50, y: 680, width: 55, height: 11 },
      { str: '$120k', x: 220, y: 680, width: 40, height: 11 },
      { str: 'Users', x: 50, y: 660, width: 40, height: 11 },
      { str: '4,200', x: 220, y: 660, width: 38, height: 11 },
    ];

    const lines = groupItemsIntoLines(items);
    const bodySize = computeBodyFontSize(lines);
    const res = reconstructPageBlocks(lines, bodySize);

    expect(res.tableCount).toBe(1);
    expect(res.markdownBlocks[0]).toBe('# Quarterly Report');
    expect(res.markdownBlocks[1]).toContain('| Metric | Value |');
    expect(res.markdownBlocks[1]).toContain('| Revenue | $120k |');
  });

  it('detects 2-column PDF layouts and orders left column before right column', () => {
    const items: RawPdfTextItem[] = [];
    for (let i = 0; i < 6; i++) {
      items.push({ str: `Left ${i}`, x: 40, y: 700 - i * 20, width: 80, height: 11 });
      items.push({ str: `Right ${i}`, x: 350, y: 700 - i * 20, width: 80, height: 11 });
    }
    const cols = splitIntoColumns(items, 600);
    expect(cols).toHaveLength(2);
    expect(cols[0][0].str).toContain('Left');
    expect(cols[1][0].str).toContain('Right');
  });

  it('moves folders cleanly and prevents cyclic subfolder moves', async () => {
    const a = await folderRepository.create('Folder A');
    const b = await folderRepository.create('Folder B', a.id);
    const c = await folderRepository.create('Folder C');

    await folderRepository.move(c.id, b.id);
    expect((await db.folders.get(c.id))?.parentId).toBe(b.id);

    await expect(folderRepository.move(a.id, c.id)).rejects.toThrow('own subfolder');
  });
});
