import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import type { EncryptedEnvelope } from '@/services/security/cryptoService';
import type { Note, NoteFormat } from '@/types/entities';

export interface CreateNoteInput {
  title?: string;
  content?: string;
  format?: NoteFormat;
  folderId?: string | null;
  projectId?: string | null;
  tags?: string[];
  isPinned?: boolean;
  isFavorite?: boolean;
  isLocked?: boolean;
  isCredential?: boolean;
  encryptedEnvelope?: EncryptedEnvelope;
}

export interface UpdateNoteInput {
  title?: string;
  content?: string;
  format?: NoteFormat;
  folderId?: string | null;
  projectId?: string | null;
  tags?: string[];
  isPinned?: boolean;
  isFavorite?: boolean;
  isArchived?: boolean;
  isLocked?: boolean;
  isCredential?: boolean;
  encryptedEnvelope?: EncryptedEnvelope;
}

export const noteRepository = {
  async getAllActive(): Promise<Note[]> {
    const all = await db.notes.toArray();
    return all
      .filter((n) => n.deletedAt === null && !n.isArchived)
      .sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  },

  async getTrashed(): Promise<Note[]> {
    const all = await db.notes.toArray();
    return all
      .filter((n) => n.deletedAt !== null)
      .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  },

  async getById(id: string): Promise<Note | undefined> {
    return db.notes.get(id);
  },

  async create(input: CreateNoteInput = {}): Promise<Note> {
    const now = Date.now();
    const note: Note = {
      id: uuidv4(),
      title: input.title ?? 'Untitled Note',
      content: input.content ?? '',
      format: input.format ?? 'markdown',
      folderId: input.folderId ?? null,
      projectId: input.projectId ?? null,
      tags: input.tags ?? [],
      isPinned: input.isPinned ?? false,
      isFavorite: input.isFavorite ?? false,
      isArchived: false,
      deletedAt: null,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    await db.notes.add(note);
    return note;
  },

  async update(id: string, patch: UpdateNoteInput): Promise<Note | undefined> {
    const existing = await db.notes.get(id);
    if (!existing) return undefined;
    const updated: Note = {
      ...existing,
      ...patch,
      version: existing.version + 1,
      updatedAt: Date.now(),
    };
    await db.notes.put(updated);
    return updated;
  },

  async softDelete(id: string): Promise<void> {
    await db.notes.update(id, {
      deletedAt: Date.now(),
      isPinned: false,
      updatedAt: Date.now(),
    });
  },

  async restore(id: string): Promise<void> {
    await db.notes.update(id, {
      deletedAt: null,
      updatedAt: Date.now(),
    });
  },

  async permanentDelete(id: string): Promise<void> {
    await db.transaction('rw', [db.notes, db.noteVersions, db.noteLinks, db.attachments], async () => {
      await db.notes.delete(id);
      await db.noteVersions.where('noteId').equals(id).delete();
      await db.noteLinks.where('sourceNoteId').equals(id).delete();
      await db.attachments.where('noteId').equals(id).delete();
    });
  },

  async duplicate(id: string): Promise<Note | undefined> {
    const source = await db.notes.get(id);
    if (!source) return undefined;
    return this.create({
      title: `${source.title} (Copy)`,
      content: source.content,
      format: source.format,
      folderId: source.folderId,
      projectId: source.projectId,
      tags: [...source.tags],
      isPinned: false,
      isFavorite: false,
    });
  },

  async archive(id: string): Promise<void> {
    await db.notes.update(id, {
      isArchived: true,
      isPinned: false,
      updatedAt: Date.now(),
    });
  },

  async unarchive(id: string): Promise<void> {
    await db.notes.update(id, {
      isArchived: false,
      updatedAt: Date.now(),
    });
  },
};
