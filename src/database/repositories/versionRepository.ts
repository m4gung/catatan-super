import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import type { Note, NoteVersion } from '@/types/entities';

export const versionRepository = {
  async getByNoteId(noteId: string): Promise<NoteVersion[]> {
    const versions = await db.noteVersions.where('noteId').equals(noteId).toArray();
    return versions.sort((a, b) => b.version - a.version);
  },

  async createSnapshot(note: Note): Promise<NoteVersion> {
    const latest = (await this.getByNoteId(note.id))[0];
    if (latest && latest.title === note.title && latest.content === note.content) {
      return latest;
    }

    const snapshot: NoteVersion = {
      id: uuidv4(),
      noteId: note.id,
      version: note.version,
      title: note.title,
      content: note.content,
      createdAt: Date.now(),
    };
    await db.noteVersions.add(snapshot);
    return snapshot;
  },
};
