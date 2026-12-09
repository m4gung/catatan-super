import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { noteRepository } from '@/database/repositories';
import {
  formatDailyNoteTitle,
  getBacklinks,
  getRelatedNotes,
  openOrCreateDailyNote,
  syncNoteLinks,
} from '@/services/knowledgeService';

describe('Phase 7: Knowledge Management & Daily Notes', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('syncs wiki-links, computes backlinks, and finds tag-related notes', async () => {
    const target = await noteRepository.create({
      title: 'System Architecture',
      content: 'Core system overview',
      tags: ['arch', 'backend'],
    });
    const source = await noteRepository.create({
      title: 'Auth Design',
      content: 'Depends on [[System Architecture]].',
      tags: ['backend'],
    });

    await syncNoteLinks(source.id, source.content);

    const backlinks = await getBacklinks(target);
    expect(backlinks).toHaveLength(1);
    expect(backlinks[0].id).toBe(source.id);

    const related = await getRelatedNotes(target);
    expect(related.some((n) => n.id === source.id)).toBe(true);
  });

  it('creates or reuses today Daily Note idempotently', async () => {
    const fixedDate = new Date('2026-12-09T09:00:00Z');
    const first = await openOrCreateDailyNote(fixedDate);
    const second = await openOrCreateDailyNote(fixedDate);

    expect(first.title).toBe(formatDailyNoteTitle(fixedDate));
    expect(second.id).toBe(first.id);
    expect(first.tags).toContain('daily');
  });
});
