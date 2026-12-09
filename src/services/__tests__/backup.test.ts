import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { folderRepository, noteRepository } from '@/database/repositories';
import {
  buildMarkdownFolderZip,
  createFullBackupBundle,
  exportMarkdownFolderZip,
  restoreFullBackupJson,
  restoreMarkdownFolderZip,
} from '@/services/backupService';

describe('Phase 8: Backup, Restore & ZIP Export', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('exports full JSON backup and restores with duplicate detection and overwrite', async () => {
    const folder = await folderRepository.create('Engineering');
    await noteRepository.create({
      title: 'Note A',
      content: 'Content A',
      folderId: folder.id,
    });

    const bundle = await createFullBackupBundle();
    const json = JSON.stringify(bundle);

    // Merge mode should skip existing Note A
    const mergeResult = await restoreFullBackupJson(json, 'merge-skip');
    expect(mergeResult.importedNotes).toBe(0);
    expect(mergeResult.skippedDuplicates).toBe(1);

    // Clear DB and restore in overwrite mode
    await db.notes.clear();
    const overwriteResult = await restoreFullBackupJson(json, 'overwrite');
    expect(overwriteResult.importedNotes).toBe(1);
    expect(await noteRepository.getAllActive()).toHaveLength(1);
  });

  it('rejects malformed or invalid backup payloads', async () => {
    await expect(restoreFullBackupJson('not json', 'merge-skip')).rejects.toThrow(
      'not valid JSON'
    );
    await expect(
      restoreFullBackupJson(JSON.stringify({ app: 'OtherApp' }), 'merge-skip')
    ).rejects.toThrow('Unsupported or invalid');
  });

  it('exports notes into a folder-structured Markdown ZIP archive', async () => {
    const folder = await folderRepository.create('Backend');
    await noteRepository.create({
      title: 'Spring Boot',
      content: '# Spring Boot',
      folderId: folder.id,
    });

    const zip = await buildMarkdownFolderZip();
    const files = Object.keys(zip.files);
    expect(files).toContain('Backend/Spring-Boot.md');

    const zipBlob = await exportMarkdownFolderZip();
    expect(zipBlob).toBeInstanceOf(Blob);
    expect(zipBlob.size).toBeGreaterThan(50);
  });

  it('includes binary attachments in Full JSON backup & restores Markdown Folder ZIP', async () => {
    const folder = await folderRepository.create('Design');
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await db.attachments.add({
      id: 'att-img-1',
      noteId: null,
      projectId: null,
      fileName: 'ui.png',
      mimeType: 'image/png',
      fileSize: pngBytes.length,
      blob: pngBytes as unknown as Blob,
      checksum: '123',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    await noteRepository.create({
      title: 'Mockup',
      content: '![UI](attachment://att-img-1)',
      folderId: folder.id,
    });

    // 1. JSON backup includes binary attachments
    const bundle = await createFullBackupBundle();
    expect(bundle.data.attachments).toHaveLength(1);
    expect(bundle.data.attachments?.[0].dataBase64).toBeTruthy();

    await db.attachments.clear();
    await db.notes.clear();
    await restoreFullBackupJson(JSON.stringify(bundle), 'overwrite');
    expect(await db.attachments.count()).toBe(1);

    // 2. Markdown Folder ZIP export -> restore round-trip
    await db.attachments.update('att-img-1', { blob: pngBytes as unknown as Blob });
    const mdZip = await buildMarkdownFolderZip();
    const mdZipBytes = await mdZip.generateAsync({ type: 'uint8array' });
    await db.notes.clear();
    await db.folders.clear();
    await db.attachments.clear();

    const restored = await restoreMarkdownFolderZip(
      new Blob([mdZipBytes as BlobPart], { type: 'application/zip' })
    );
    expect(restored.importedNotes).toBe(1);
    const notes = await noteRepository.getAllActive();
    expect(notes[0].content).toContain('attachment://');
    expect(await db.attachments.count()).toBe(1);
  });

  it('preserves nested folder and subfolder hierarchy across Markdown ZIP export & restore', async () => {
    const root = await folderRepository.create('Engineering', null);
    const child = await folderRepository.create('Backend', root.id);
    const grand = await folderRepository.create('API', child.id);

    await noteRepository.create({
      title: 'Endpoints',
      content: '# API Spec',
      folderId: grand.id,
    });

    const zip = await buildMarkdownFolderZip();
    expect(zip.file('Engineering/Backend/API/Endpoints.md')).toBeTruthy();

    const bytes = await zip.generateAsync({ type: 'uint8array' });
    await db.notes.clear();
    await db.folders.clear();

    await restoreMarkdownFolderZip(new Blob([bytes as BlobPart], { type: 'application/zip' }));

    const restoredFolders = await db.folders.toArray();
    const restoredRoot = restoredFolders.find((f) => f.name === 'Engineering');
    const restoredChild = restoredFolders.find((f) => f.name === 'Backend');
    const restoredGrand = restoredFolders.find((f) => f.name === 'API');
    expect(restoredRoot?.parentId).toBeNull();
    expect(restoredChild?.parentId).toBe(restoredRoot?.id);
    expect(restoredGrand?.parentId).toBe(restoredChild?.id);

    const restoredNotes = await noteRepository.getAllActive();
    expect(restoredNotes[0].folderId).toBe(restoredGrand?.id);
  });
});
