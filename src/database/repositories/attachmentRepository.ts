import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import {
  computeBlobChecksum,
  detectImageDimensions,
  inferImageMimeType,
  optimizeImageBlob,
  sanitizeSvgContent,
  validateImageSignature,
  type ImageQualityPreset,
} from '@/services/imageService';
import type { Attachment, Note } from '@/types/entities';

export const attachmentRepository = {
  async getAll(): Promise<Attachment[]> {
    const all = await db.attachments.toArray();
    return all.sort((a, b) => b.createdAt - a.createdAt);
  },

  async getById(id: string): Promise<Attachment | undefined> {
    return db.attachments.get(id);
  },

  async saveImageFile(
    file: File | Blob,
    options: {
      fileName: string;
      mimeType: string;
      noteId?: string | null;
      projectId?: string | null;
      quality?: ImageQualityPreset;
    }
  ): Promise<Attachment> {
    const resolvedMime = inferImageMimeType(options.fileName, options.mimeType);
    const valid = await validateImageSignature(file, resolvedMime);
    if (!valid) {
      throw new Error(`Invalid or unsupported image file: ${options.fileName}`);
    }

    let finalBlob: Blob = file;
    if (resolvedMime === 'image/svg+xml') {
      const text = await file.text();
      const sanitized = sanitizeSvgContent(text);
      finalBlob = new Blob([sanitized], { type: 'image/svg+xml' });
    } else if (options.quality && options.quality !== 'original') {
      finalBlob = await optimizeImageBlob(file, resolvedMime, options.quality);
    }

    const [checksum, dims] = await Promise.all([
      computeBlobChecksum(finalBlob),
      detectImageDimensions(finalBlob),
    ]);

    const now = Date.now();
    const attachment: Attachment = {
      id: uuidv4(),
      noteId: options.noteId ?? null,
      projectId: options.projectId ?? null,
      fileName: options.fileName || 'image.png',
      mimeType: finalBlob.type || resolvedMime,
      fileSize: finalBlob.size,
      blob: finalBlob,
      width: dims.width,
      height: dims.height,
      checksum,
      createdAt: now,
      updatedAt: now,
    };

    await db.attachments.add(attachment);
    return attachment;
  },

  async rename(id: string, fileName: string): Promise<void> {
    await db.attachments.update(id, {
      fileName: fileName.trim() || 'image.png',
      updatedAt: Date.now(),
    });
  },

  async findReferencingNotes(attachmentId: string): Promise<Note[]> {
    const allNotes = await db.notes.toArray();
    return allNotes.filter(
      (n) => n.deletedAt === null && n.content.includes(`attachment://${attachmentId}`)
    );
  },

  async delete(id: string): Promise<void> {
    await db.attachments.delete(id);
  },
};
