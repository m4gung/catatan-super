import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { folderRepository, noteRepository, settingsRepository, versionRepository } from '@/database/repositories';
import { seedInitialData } from '@/database/seed';

describe('Phase 1: Database & Repositories', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('seeds initial folders, welcome note, and default settings once', async () => {
    await seedInitialData();
    await seedInitialData(); // idempotent

    const notes = await noteRepository.getAllActive();
    const folders = await folderRepository.getAll();
    const settings = await settingsRepository.get();

    expect(notes).toHaveLength(1);
    expect(notes[0].title).toBe('Welcome to SuperNotes');
    expect(folders).toHaveLength(2);
    expect(settings.theme).toBe('system');
  });

  it('creates, updates, soft-deletes, restores, and permanently deletes a note', async () => {
    const created = await noteRepository.create({
      title: 'Architecture Note',
      content: 'Offline-first IndexedDB',
      tags: ['arch'],
    });
    expect(created.version).toBe(1);

    const updated = await noteRepository.update(created.id, { title: 'Updated Note' });
    expect(updated?.title).toBe('Updated Note');
    expect(updated?.version).toBe(2);

    await noteRepository.softDelete(created.id);
    expect(await noteRepository.getAllActive()).toHaveLength(0);
    expect(await noteRepository.getTrashed()).toHaveLength(1);

    await noteRepository.restore(created.id);
    expect(await noteRepository.getAllActive()).toHaveLength(1);

    await noteRepository.permanentDelete(created.id);
    expect(await noteRepository.getById(created.id)).toBeUndefined();
  });

  it('creates, renames, and deletes folders without losing notes', async () => {
    const folder = await folderRepository.create('Backend');
    const note = await noteRepository.create({ title: 'API Spec', folderId: folder.id });

    await folderRepository.rename(folder.id, 'Spring Boot');
    const folders = await folderRepository.getAll();
    expect(folders[0].name).toBe('Spring Boot');

    await folderRepository.delete(folder.id);
    const updatedNote = await noteRepository.getById(note.id);
    expect(updatedNote?.folderId).toBeNull();
  });

  it('creates nested subfolders and deletes descendant folders recursively', async () => {
    const parent = await folderRepository.create('Engineering');
    const child = await folderRepository.create('Backend', parent.id);
    const grandchild = await folderRepository.create('Spring Boot', child.id);
    const note = await noteRepository.create({ title: 'JPA Tips', folderId: grandchild.id });

    expect(child.parentId).toBe(parent.id);
    expect(grandchild.parentId).toBe(child.id);

    await folderRepository.delete(parent.id);
    expect(await folderRepository.getAll()).toHaveLength(0);
    expect((await noteRepository.getById(note.id))?.folderId).toBeNull();
  });

  it('duplicates, archives, unarchives, and saves version snapshots', async () => {
    const note = await noteRepository.create({
      title: 'Original',
      content: 'v1 content',
      tags: ['dev'],
    });

    const copy = await noteRepository.duplicate(note.id);
    expect(copy?.title).toBe('Original (Copy)');
    expect(copy?.tags).toEqual(['dev']);

    await versionRepository.createSnapshot(note);
    const updated = await noteRepository.update(note.id, { content: 'v2 content' });
    if (updated) await versionRepository.createSnapshot(updated);

    const versions = await versionRepository.getByNoteId(note.id);
    expect(versions).toHaveLength(2);
    expect(versions[0].content).toBe('v2 content');

    await noteRepository.archive(note.id);
    expect((await noteRepository.getById(note.id))?.isArchived).toBe(true);
    await noteRepository.unarchive(note.id);
    expect((await noteRepository.getById(note.id))?.isArchived).toBe(false);
  });
});
