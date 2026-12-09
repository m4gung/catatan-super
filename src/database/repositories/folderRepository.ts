import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import type { Folder } from '@/types/entities';

export const folderRepository = {
  async getAll(): Promise<Folder[]> {
    return db.folders.orderBy('sortOrder').toArray();
  },

  async create(name: string, parentId: string | null = null, projectId: string | null = null): Promise<Folder> {
    const count = await db.folders.count();
    const now = Date.now();
    const folder: Folder = {
      id: uuidv4(),
      name: name.trim() || 'New Folder',
      parentId,
      projectId,
      sortOrder: count,
      createdAt: now,
      updatedAt: now,
    };
    await db.folders.add(folder);
    return folder;
  },

  async rename(id: string, name: string): Promise<void> {
    await db.folders.update(id, { name: name.trim(), updatedAt: Date.now() });
  },

  async move(id: string, targetParentId: string | null): Promise<void> {
    if (id === targetParentId) return;
    if (targetParentId) {
      const all = await db.folders.toArray();
      const parentMap = new Map(all.map((f) => [f.id, f.parentId]));
      let cursor: string | null | undefined = targetParentId;
      while (cursor) {
        if (cursor === id) {
          throw new Error('Cannot move a folder into its own subfolder.');
        }
        cursor = parentMap.get(cursor);
      }
    }
    await db.folders.update(id, { parentId: targetParentId, updatedAt: Date.now() });
  },

  async delete(id: string): Promise<void> {
    await db.transaction('rw', [db.folders, db.notes], async () => {
      const allFolders = await db.folders.toArray();
      const idsToDelete = new Set<string>([id]);
      let added = true;
      while (added) {
        added = false;
        for (const f of allFolders) {
          if (f.parentId && idsToDelete.has(f.parentId) && !idsToDelete.has(f.id)) {
            idsToDelete.add(f.id);
            added = true;
          }
        }
      }

      for (const delId of idsToDelete) {
        await db.notes.where('folderId').equals(delId).modify({ folderId: null });
        await db.folders.delete(delId);
      }
    });
  },
};
