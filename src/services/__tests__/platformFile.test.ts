import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/database/db';
import {
  getRuntimePlatform,
  isTauriRuntime,
  saveBlobCrossPlatform,
} from '@/services/platformFileService';
import { createFullBackupBundle, restoreFullBackupJson } from '@/services/backupService';
import { noteRepository } from '@/database/repositories';

describe('Phase 17: Cross-Platform File & Multi-Device Backup', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });
  it('detects web runtime when __TAURI_INTERNALS__ is absent', () => {
    expect(isTauriRuntime()).toBe(false);
    expect(getRuntimePlatform()).toBe('web');
  });

  it('saves blob via web download fallback when not running in Tauri', async () => {
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn().mockReturnValue('blob:mock');
    URL.revokeObjectURL = vi.fn();

    const ok = await saveBlobCrossPlatform(new Blob(['hello']), 'note.md');
    expect(ok).toBe(true);
    expect(URL.createObjectURL).toHaveBeenCalled();

    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  });

  it('creates portable backup bundle with sourcePlatform and restores across platforms', async () => {
    await noteRepository.create({ title: 'Cross-Device Note', content: 'Sync test' });
    const bundle = await createFullBackupBundle();
    expect(bundle.sourcePlatform).toBe('web');

    // Simulate backup originating from desktop app being restored on web/mobile
    const desktopBundle = JSON.stringify({ ...bundle, sourcePlatform: 'desktop' });
    const res = await restoreFullBackupJson(desktopBundle, 'overwrite');
    expect(res.importedNotes).toBeGreaterThanOrEqual(1);
  });
});
