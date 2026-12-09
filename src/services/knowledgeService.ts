import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import { folderRepository, noteRepository } from '@/database/repositories';
import { extractWikiLinks } from '@/services/markdownService';
import type { Note } from '@/types/entities';

/**
 * Synchronizes [[Wiki-Link]] edges in db.noteLinks whenever a note is saved.
 */
export async function syncNoteLinks(sourceNoteId: string, content: string): Promise<void> {
  const targetTitles = extractWikiLinks(content);
  const allNotes = await db.notes.toArray();
  const titleMap = new Map<string, string>();
  for (const n of allNotes) {
    if (n.deletedAt === null) {
      titleMap.set(n.title.trim().toLowerCase(), n.id);
    }
  }

  const now = Date.now();
  await db.transaction('rw', db.noteLinks, async () => {
    await db.noteLinks.where('sourceNoteId').equals(sourceNoteId).delete();
    if (targetTitles.length === 0) return;

    const links = targetTitles.map((targetTitle) => ({
      id: uuidv4(),
      sourceNoteId,
      targetNoteId: titleMap.get(targetTitle.toLowerCase()) ?? null,
      targetTitle,
      createdAt: now,
    }));
    await db.noteLinks.bulkAdd(links);
  });
}

export async function getBacklinks(note: Note): Promise<Note[]> {
  const allLinks = await db.noteLinks.toArray();
  const normalizedTitle = note.title.trim().toLowerCase();
  const sourceIds = new Set(
    allLinks
      .filter(
        (l) =>
          l.sourceNoteId !== note.id &&
          (l.targetNoteId === note.id || l.targetTitle.trim().toLowerCase() === normalizedTitle)
      )
      .map((l) => l.sourceNoteId)
  );

  if (sourceIds.size === 0) return [];
  const allNotes = await db.notes.toArray();
  return allNotes.filter((n) => sourceIds.has(n.id) && n.deletedAt === null);
}

export async function getRelatedNotes(note: Note): Promise<Note[]> {
  if (note.tags.length === 0) return [];
  const tagSet = new Set(note.tags);
  const allNotes = await db.notes.toArray();
  return allNotes
    .filter(
      (n) =>
        n.id !== note.id &&
        n.deletedAt === null &&
        !n.isArchived &&
        n.tags.some((t) => tagSet.has(t))
    )
    .slice(0, 6);
}

export function formatDailyNoteTitle(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function openOrCreateDailyNote(date = new Date()): Promise<Note> {
  const title = formatDailyNoteTitle(date);
  const allNotes = await db.notes.toArray();
  const existing = allNotes.find(
    (n) => n.deletedAt === null && n.title.trim() === title
  );
  if (existing) return existing;

  const folders = await folderRepository.getAll();
  let dailyFolder = folders.find((f) => f.name.toLowerCase() === 'daily notes');
  if (!dailyFolder) {
    dailyFolder = await folderRepository.create('Daily Notes');
  }

  return noteRepository.create({
    title,
    folderId: dailyFolder.id,
    tags: ['daily'],
    format: 'markdown',
    content: `# Daily Note — ${title}

## Priorities
- [ ] 

## Notes & Logs


## Reflections
`,
  });
}
