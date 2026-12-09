import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { attachmentRepository, noteRepository } from '@/database/repositories';
import { sanitizeSvgContent, validateImageSignature } from '@/services/imageService';

describe('Phase 9: Image Insertion & Attachment Management', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('validates PNG magic bytes and rejects spoofed binaries', async () => {
    const validPng = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
      type: 'image/png',
    });
    const fakePng = new Blob(['not a png'], { type: 'image/png' });

    expect(await validateImageSignature(validPng, 'image/png')).toBe(true);
    expect(await validateImageSignature(fakePng, 'image/png')).toBe(false);
  });

  it('sanitizes dangerous SVG scripts and event handlers', () => {
    const dirty = '<svg onload="alert(1)"><script>evil()</script><rect width="10" height="10"/></svg>';
    const clean = sanitizeSvgContent(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onload=');
    expect(clean).toContain('<rect');
  });

  it('saves attachment Blob in IndexedDB and finds referencing notes', async () => {
    const pngBlob = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], {
      type: 'image/png',
    });
    const saved = await attachmentRepository.saveImageFile(pngBlob, {
      fileName: 'arch.png',
      mimeType: 'image/png',
    });
    expect(saved.checksum).toBeTruthy();

    const note = await noteRepository.create({
      title: 'Diagram Note',
      content: `![Arch](attachment://${saved.id})`,
    });

    const refs = await attachmentRepository.findReferencingNotes(saved.id);
    expect(refs).toHaveLength(1);
    expect(refs[0].id).toBe(note.id);
  });
});
