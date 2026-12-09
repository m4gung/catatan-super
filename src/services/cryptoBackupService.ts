import JSZip from 'jszip';
import { db } from '@/database/db';
import { createFullBackupBundle, type RestoreSummary } from '@/services/backupService';
import { sanitizeFilename } from '@/services/diagramExportService';
import { triggerBlobDownload } from '@/services/documentExportService';
import type { Attachment } from '@/types/entities';

const MAGIC_HEADER = new TextEncoder().encode('SNENC1'); // 6 bytes

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptBytesAesGcm(
  plainBytes: Uint8Array,
  passphrase: string
): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    plainBytes as BufferSource
  );
  const cipherBytes = new Uint8Array(cipherBuf);
  const out = new Uint8Array(MAGIC_HEADER.length + salt.length + iv.length + cipherBytes.length);
  out.set(MAGIC_HEADER, 0);
  out.set(salt, MAGIC_HEADER.length);
  out.set(iv, MAGIC_HEADER.length + salt.length);
  out.set(cipherBytes, MAGIC_HEADER.length + salt.length + iv.length);
  return out;
}

export async function decryptBytesAesGcm(
  encryptedBytes: Uint8Array,
  passphrase: string
): Promise<Uint8Array> {
  const headerStr = new TextDecoder().decode(encryptedBytes.slice(0, MAGIC_HEADER.length));
  if (headerStr !== 'SNENC1') {
    throw new Error('Not a valid encrypted SuperNotes backup.');
  }
  const saltStart = MAGIC_HEADER.length;
  const ivStart = saltStart + 16;
  const dataStart = ivStart + 12;
  const salt = encryptedBytes.slice(saltStart, ivStart);
  const iv = encryptedBytes.slice(ivStart, dataStart);
  const cipherBytes = encryptedBytes.slice(dataStart);
  const key = await deriveKey(passphrase, salt);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipherBytes as BufferSource
  );
  return new Uint8Array(plainBuf);
}

export async function createPortableZipBlob(passphrase?: string): Promise<{
  blob: Blob;
  contentHash: string;
  encrypted: boolean;
}> {
  const bundle = await createFullBackupBundle();
  const attachments = await db.attachments.toArray();
  const zip = new JSZip();

  const attMeta = attachments.map((a) => ({
    id: a.id,
    noteId: a.noteId,
    projectId: a.projectId,
    fileName: a.fileName,
    mimeType: a.mimeType,
    fileSize: a.fileSize,
    width: a.width,
    height: a.height,
    checksum: a.checksum,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    zipPath: `attachments/${a.id}-${sanitizeFilename(a.fileName)}`,
  }));

  for (let idx = 0; idx < attachments.length; idx++) {
    const att = attachments[idx];
    const rawBlob = att.blob as unknown;
    if (rawBlob instanceof Blob) {
      const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as ArrayBuffer);
        reader.onerror = () => reject(reader.error);
        reader.readAsArrayBuffer(rawBlob);
      });
      zip.file(attMeta[idx].zipPath, buf);
    } else if (rawBlob instanceof ArrayBuffer || ArrayBuffer.isView(rawBlob)) {
      zip.file(attMeta[idx].zipPath, rawBlob as ArrayBuffer);
    } else {
      zip.file(attMeta[idx].zipPath, new Uint8Array(0));
    }
  }

  zip.file('notes.json', JSON.stringify(bundle.data.notes, null, 2));
  zip.file('folders.json', JSON.stringify(bundle.data.folders, null, 2));
  zip.file('tags.json', JSON.stringify(bundle.data.tags, null, 2));
  zip.file('projects.json', JSON.stringify(bundle.data.projects, null, 2));
  zip.file('snippets.json', JSON.stringify(bundle.data.codeSnippets, null, 2));
  zip.file('diagrams.json', JSON.stringify(bundle.data.diagrams, null, 2));
  zip.file('noteVersions.json', JSON.stringify(bundle.data.noteVersions, null, 2));
  zip.file('noteLinks.json', JSON.stringify(bundle.data.noteLinks, null, 2));
  zip.file('attachments.json', JSON.stringify(attMeta, null, 2));

  for (const n of bundle.data.notes) {
    if (n.deletedAt === null) {
      zip.file(`markdown/${sanitizeFilename(n.title || n.id)}.md`, n.content);
    }
  }

  const contentPayload = JSON.stringify(bundle.data);
  let contentHash = `size-${contentPayload.length}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(contentPayload)
    );
    contentHash = Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        app: 'SuperNotes',
        schemaVersion: 1,
        exportedAt: bundle.exportedAt,
        contentHash,
        noteCount: bundle.data.notes.length,
        attachmentCount: attachments.length,
      },
      null,
      2
    )
  );

  const zipBytes = await zip.generateAsync({ type: 'uint8array' });
  if (passphrase && passphrase.trim().length > 0) {
    const encryptedBytes = await encryptBytesAesGcm(zipBytes, passphrase.trim());
    return {
      blob: new Blob([encryptedBytes as BlobPart], { type: 'application/octet-stream' }),
      contentHash,
      encrypted: true,
    };
  }

  return {
    blob: new Blob([zipBytes as BlobPart], { type: 'application/zip' }),
    contentHash,
    encrypted: false,
  };
}

export async function restorePortableZipBlob(
  fileBlob: Blob,
  passphrase?: string
): Promise<RestoreSummary> {
  const rawBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(fileBlob);
  });

  let bytes: Uint8Array = new Uint8Array(rawBuf);
  const head = new TextDecoder().decode(bytes.slice(0, 6));
  if (head === 'SNENC1') {
    if (!passphrase?.trim()) {
      throw new Error('This backup is encrypted. Please enter your decryption passphrase.');
    }
    bytes = await decryptBytesAesGcm(bytes, passphrase.trim());
  }

  const zip = await JSZip.loadAsync(bytes);
  const manifestFile = zip.file('manifest.json');
  if (!manifestFile) {
    throw new Error('Invalid SuperNotes backup ZIP: missing manifest.json.');
  }
  const manifest = JSON.parse(await manifestFile.async('string')) as { app?: string };
  if (manifest.app !== 'SuperNotes') {
    throw new Error('Invalid SuperNotes backup manifest.');
  }

  const readJson = async <T>(name: string, fallback: T): Promise<T> => {
    const f = zip.file(name);
    return f ? (JSON.parse(await f.async('string')) as T) : fallback;
  };

  const notes = await readJson('notes.json', []);
  const folders = await readJson('folders.json', []);
  const tags = await readJson('tags.json', []);
  const projects = await readJson('projects.json', []);
  const snippets = await readJson('snippets.json', []);
  const diagrams = await readJson('diagrams.json', []);
  const versions = await readJson('noteVersions.json', []);
  const links = await readJson('noteLinks.json', []);
  const attMeta = await readJson<
    Array<Omit<Attachment, 'blob'> & { zipPath: string }>
  >('attachments.json', []);

  const restoredAttachments: Attachment[] = [];
  for (const meta of attMeta) {
    const f = zip.file(meta.zipPath);
    if (f) {
      const bytes = await f.async('uint8array');
      const blob = new Blob([bytes as BlobPart], { type: meta.mimeType });
      restoredAttachments.push({
        id: meta.id,
        noteId: meta.noteId,
        projectId: meta.projectId,
        fileName: meta.fileName,
        mimeType: meta.mimeType,
        fileSize: meta.fileSize,
        blob,
        width: meta.width,
        height: meta.height,
        checksum: meta.checksum,
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt,
      });
    }
  }

  await db.transaction(
    'rw',
    [
      db.notes,
      db.folders,
      db.tags,
      db.projects,
      db.codeSnippets,
      db.diagrams,
      db.noteVersions,
      db.noteLinks,
      db.attachments,
    ],
    async () => {
      if (folders.length) await db.folders.bulkPut(folders);
      if (tags.length) await db.tags.bulkPut(tags);
      if (projects.length) await db.projects.bulkPut(projects);
      if (notes.length) await db.notes.bulkPut(notes);
      if (snippets.length) await db.codeSnippets.bulkPut(snippets);
      if (diagrams.length) await db.diagrams.bulkPut(diagrams);
      if (versions.length) await db.noteVersions.bulkPut(versions);
      if (links.length) await db.noteLinks.bulkPut(links);
      if (restoredAttachments.length) await db.attachments.bulkPut(restoredAttachments);
    }
  );

  return {
    importedNotes: notes.length,
    skippedDuplicates: 0,
    totalRestored: notes.length + folders.length + restoredAttachments.length,
  };
}

export async function downloadPortableZipBackup(passphrase?: string): Promise<void> {
  const { blob, encrypted } = await createPortableZipBlob(passphrase);
  const stamp = new Date().toISOString().slice(0, 10);
  const ext = encrypted ? 'snbackup.enc' : 'zip';
  triggerBlobDownload(blob, `supernotes-portable-${stamp}.${ext}`);
}
