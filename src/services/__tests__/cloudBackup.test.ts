import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { attachmentRepository, noteRepository } from '@/database/repositories';
import {
  createPortableZipBlob,
  decryptBytesAesGcm,
  encryptBytesAesGcm,
  restorePortableZipBlob,
} from '@/services/cryptoBackupService';
import {
  detectNoteConflict,
  resolveConflictByVersion,
} from '@/services/firebaseSyncService';

describe('Phase 11: Portable Encrypted ZIP & Cloud Sync', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('encrypts and decrypts payloads with AES-256-GCM and rejects wrong passphrase', async () => {
    const plain = new TextEncoder().encode('SuperNotes secret backup payload');
    const encrypted = await encryptBytesAesGcm(plain, 'my-strong-pass');
    const decrypted = await decryptBytesAesGcm(encrypted, 'my-strong-pass');
    expect(new TextDecoder().decode(decrypted)).toBe('SuperNotes secret backup payload');

    await expect(decryptBytesAesGcm(encrypted, 'wrong-pass')).rejects.toThrow();
  });

  it('creates and restores an encrypted portable ZIP including attachments', async () => {
    const pngBlob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
      type: 'image/png',
    });
    const att = await attachmentRepository.saveImageFile(pngBlob, {
      fileName: 'diagram.png',
      mimeType: 'image/png',
    });
    await noteRepository.create({
      title: 'Encrypted Note',
      content: `![Diagram](attachment://${att.id})`,
    });

    const { blob, encrypted } = await createPortableZipBlob('secret123');
    expect(encrypted).toBe(true);

    await db.notes.clear();
    await db.attachments.clear();

    const summary = await restorePortableZipBlob(blob, 'secret123');
    expect(summary.importedNotes).toBe(1);
    expect(await db.attachments.count()).toBe(1);
  });

  it('detects version conflicts and resolves by higher version without silent overwrite', () => {
    const base = {
      id: '1',
      title: 'Doc',
      content: 'local',
      format: 'markdown' as const,
      folderId: null,
      projectId: null,
      tags: [],
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      deletedAt: null,
      version: 2,
      createdAt: 100,
      updatedAt: 200,
    };
    const remote = { ...base, content: 'remote', version: 3, updatedAt: 150 };
    expect(detectNoteConflict(base, remote)).not.toBeNull();
    expect(resolveConflictByVersion(base, remote).content).toBe('remote');
  });
});
