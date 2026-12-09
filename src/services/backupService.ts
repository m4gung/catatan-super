import JSZip from 'jszip';
import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import { sanitizeFilename } from '@/services/diagramExportService';
import { triggerBlobDownload } from '@/services/documentExportService';
import { getRuntimePlatform, type RuntimePlatform } from '@/services/platformFileService';
import { inferImageMimeType } from '@/services/imageService';
import { titleFromFilename } from '@/services/markdownService';
import type {
  AppSettings,
  Attachment,
  CodeSnippet,
  Diagram,
  Folder,
  Note,
  NoteLink,
  NoteVersion,
  Project,
  Tag,
  Template,
} from '@/types/entities';

export interface SerializedAttachment {
  id: string;
  noteId: string | null;
  projectId: string | null;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width?: number;
  height?: number;
  checksum: string;
  createdAt: number;
  updatedAt: number;
  dataBase64: string;
}

export interface SuperNotesBackupBundle {
  app: 'SuperNotes';
  schemaVersion: 1;
  sourcePlatform?: RuntimePlatform;
  exportedAt: number;
  data: {
    notes: Note[];
    folders: Folder[];
    tags: Tag[];
    projects: Project[];
    codeSnippets: CodeSnippet[];
    diagrams: Diagram[];
    noteVersions: NoteVersion[];
    templates: Template[];
    noteLinks: NoteLink[];
    appSettings: AppSettings[];
    attachments?: SerializedAttachment[];
  };
}

export type RestoreMode = 'merge-skip' | 'overwrite';

export interface RestoreSummary {
  importedNotes: number;
  skippedDuplicates: number;
  totalRestored: number;
}

async function blobToBase64(blob: unknown): Promise<string> {
  let bytes: Uint8Array;
  if (blob instanceof Blob) {
    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    bytes = new Uint8Array(buf);
  } else if (blob instanceof ArrayBuffer) {
    bytes = new Uint8Array(blob);
  } else if (ArrayBuffer.isView(blob)) {
    bytes = new Uint8Array(blob.buffer, blob.byteOffset, blob.byteLength);
  } else {
    return '';
  }

  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  if (!base64) return new Blob([], { type: mimeType });
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function createFullBackupBundle(): Promise<SuperNotesBackupBundle> {
  const [
    notes,
    folders,
    tags,
    projects,
    codeSnippets,
    diagrams,
    noteVersions,
    templates,
    noteLinks,
    appSettings,
    rawAttachments,
  ] = await Promise.all([
    db.notes.toArray(),
    db.folders.toArray(),
    db.tags.toArray(),
    db.projects.toArray(),
    db.codeSnippets.toArray(),
    db.diagrams.toArray(),
    db.noteVersions.toArray(),
    db.templates.toArray(),
    db.noteLinks.toArray(),
    db.appSettings.toArray(),
    db.attachments.toArray(),
  ]);

  const attachments: SerializedAttachment[] = await Promise.all(
    rawAttachments.map(async (att) => ({
      id: att.id,
      noteId: att.noteId,
      projectId: att.projectId,
      fileName: att.fileName,
      mimeType: att.mimeType,
      fileSize: att.fileSize,
      width: att.width,
      height: att.height,
      checksum: att.checksum,
      createdAt: att.createdAt,
      updatedAt: att.updatedAt,
      dataBase64: await blobToBase64(att.blob),
    }))
  );

  return {
    app: 'SuperNotes',
    schemaVersion: 1,
    sourcePlatform: getRuntimePlatform(),
    exportedAt: Date.now(),
    data: {
      notes,
      folders,
      tags,
      projects,
      codeSnippets,
      diagrams,
      noteVersions,
      templates,
      noteLinks,
      appSettings,
      attachments,
    },
  };
}

export async function downloadFullBackupJson(): Promise<void> {
  const bundle = await createFullBackupBundle();
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `supernotes-backup-${stamp}.json`);
}

export function validateBackupPayload(raw: unknown): SuperNotesBackupBundle {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid backup file: expected a JSON object.');
  }
  const obj = raw as Partial<SuperNotesBackupBundle>;
  if (obj.app !== 'SuperNotes' || obj.schemaVersion !== 1 || !obj.data) {
    throw new Error('Unsupported or invalid SuperNotes backup format.');
  }
  if (!Array.isArray(obj.data.notes) || !Array.isArray(obj.data.folders)) {
    throw new Error('Backup file is missing required notes or folders arrays.');
  }
  return obj as SuperNotesBackupBundle;
}

export async function restoreFullBackupJson(
  jsonText: string,
  mode: RestoreMode = 'merge-skip'
): Promise<RestoreSummary> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }

  const bundle = validateBackupPayload(parsed);
  const { data } = bundle;

  let importedNotes = 0;
  let skippedDuplicates = 0;
  let totalRestored = 0;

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
      db.templates,
      db.noteLinks,
      db.appSettings,
      db.attachments,
    ],
    async () => {
      const deserializedAttachments: Attachment[] = (data.attachments ?? []).map((att) => ({
        id: att.id,
        noteId: att.noteId,
        projectId: att.projectId,
        fileName: att.fileName,
        mimeType: att.mimeType,
        fileSize: att.fileSize,
        blob: base64ToBlob(att.dataBase64, att.mimeType),
        width: att.width,
        height: att.height,
        checksum: att.checksum,
        createdAt: att.createdAt,
        updatedAt: att.updatedAt,
      }));

      if (mode === 'overwrite') {
        await Promise.all([
          db.notes.clear(),
          db.folders.clear(),
          db.tags.clear(),
          db.projects.clear(),
          db.codeSnippets.clear(),
          db.diagrams.clear(),
          db.noteVersions.clear(),
          db.templates.clear(),
          db.noteLinks.clear(),
          db.attachments.clear(),
        ]);

        if (data.folders?.length) await db.folders.bulkPut(data.folders);
        if (data.tags?.length) await db.tags.bulkPut(data.tags);
        if (data.projects?.length) await db.projects.bulkPut(data.projects);
        if (data.notes?.length) await db.notes.bulkPut(data.notes);
        if (data.codeSnippets?.length) await db.codeSnippets.bulkPut(data.codeSnippets);
        if (data.diagrams?.length) await db.diagrams.bulkPut(data.diagrams);
        if (data.noteVersions?.length) await db.noteVersions.bulkPut(data.noteVersions);
        if (data.templates?.length) await db.templates.bulkPut(data.templates);
        if (data.noteLinks?.length) await db.noteLinks.bulkPut(data.noteLinks);
        if (data.appSettings?.length) await db.appSettings.bulkPut(data.appSettings);
        if (deserializedAttachments.length) await db.attachments.bulkPut(deserializedAttachments);

        importedNotes = data.notes.length;
        totalRestored =
          data.notes.length +
          (data.folders?.length ?? 0) +
          (data.projects?.length ?? 0) +
          (data.codeSnippets?.length ?? 0) +
          (data.diagrams?.length ?? 0) +
          deserializedAttachments.length;
        return;
      }

      // merge-skip mode with duplicate detection by ID
      const existingNoteIds = new Set((await db.notes.toArray()).map((n) => n.id));
      const newNotes = data.notes.filter((n) => {
        if (existingNoteIds.has(n.id)) {
          skippedDuplicates++;
          return false;
        }
        return true;
      });
      if (newNotes.length) await db.notes.bulkAdd(newNotes);
      importedNotes = newNotes.length;

      const existingFolderIds = new Set((await db.folders.toArray()).map((f) => f.id));
      const newFolders = (data.folders ?? []).filter((f) => !existingFolderIds.has(f.id));
      if (newFolders.length) await db.folders.bulkAdd(newFolders);

      const existingProjectIds = new Set((await db.projects.toArray()).map((p) => p.id));
      const newProjects = (data.projects ?? []).filter((p) => !existingProjectIds.has(p.id));
      if (newProjects.length) await db.projects.bulkAdd(newProjects);

      const existingSnippetIds = new Set((await db.codeSnippets.toArray()).map((s) => s.id));
      const newSnippets = (data.codeSnippets ?? []).filter((s) => !existingSnippetIds.has(s.id));
      if (newSnippets.length) await db.codeSnippets.bulkAdd(newSnippets);

      const existingDiagramIds = new Set((await db.diagrams.toArray()).map((d) => d.id));
      const newDiagrams = (data.diagrams ?? []).filter((d) => !existingDiagramIds.has(d.id));
      if (newDiagrams.length) await db.diagrams.bulkAdd(newDiagrams);

      const existingAttIds = new Set((await db.attachments.toArray()).map((a) => a.id));
      const newAtts = deserializedAttachments.filter((a) => !existingAttIds.has(a.id));
      if (newAtts.length) await db.attachments.bulkAdd(newAtts);

      totalRestored =
        newNotes.length +
        newFolders.length +
        newProjects.length +
        newSnippets.length +
        newDiagrams.length +
        newAtts.length;
    }
  );

  return { importedNotes, skippedDuplicates, totalRestored };
}

function buildFolderPathMap(folders: Folder[]): Map<string, string> {
  const byId = new Map(folders.map((f) => [f.id, f]));
  const cache = new Map<string, string>();

  const resolvePath = (folderId: string, seen = new Set<string>()): string => {
    if (cache.has(folderId)) return cache.get(folderId)!;
    const folder = byId.get(folderId);
    if (!folder) return 'Uncategorized';
    const safeName = sanitizeFilename(folder.name);
    if (!folder.parentId || seen.has(folder.parentId) || !byId.has(folder.parentId)) {
      cache.set(folderId, safeName);
      return safeName;
    }
    seen.add(folderId);
    const parentPath = resolvePath(folder.parentId, seen);
    const full = `${parentPath}/${safeName}`;
    cache.set(folderId, full);
    return full;
  };

  for (const f of folders) {
    resolvePath(f.id);
  }
  return cache;
}

export async function buildMarkdownFolderZip(): Promise<JSZip> {
  const [notes, folders, attachments] = await Promise.all([
    db.notes.toArray(),
    db.folders.toArray(),
    db.attachments.toArray(),
  ]);
  const folderPathMap = buildFolderPathMap(folders);
  const attMap = new Map(attachments.map((a) => [a.id, a]));
  const zip = new JSZip();

  // Ensure empty folders/subfolders are also preserved in the archive
  for (const folder of folders) {
    const folderPath = folderPathMap.get(folder.id);
    if (folderPath) {
      zip.folder(folderPath);
    }
  }

  for (const note of notes) {
    if (note.deletedAt !== null) continue;
    const folderPath = note.folderId
      ? (folderPathMap.get(note.folderId) ?? 'Uncategorized')
      : 'Quick-Notes';
    const depth = folderPath.split('/').filter(Boolean).length;
    const relPrefix = '../'.repeat(depth);
    const fileName = `${sanitizeFilename(note.title || 'untitled')}.md`;
    let mdContent = note.content;

    // Export referenced attachment:// images into attachments/ and rewrite relative paths
    const matches = mdContent.matchAll(/attachment:\/\/([a-zA-Z0-9-]+)/g);
    for (const m of matches) {
      const attId = m[1];
      const att = attMap.get(attId);
      if (att && att.blob) {
        const safeAttName = `${att.id.slice(0, 8)}-${sanitizeFilename(att.fileName)}`;
        const raw = att.blob as unknown;
        if (raw instanceof Blob) {
          const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as ArrayBuffer);
            reader.onerror = () => reject(reader.error);
            reader.readAsArrayBuffer(raw);
          });
          zip.file(`attachments/${safeAttName}`, buf);
        } else if (raw instanceof ArrayBuffer || ArrayBuffer.isView(raw)) {
          zip.file(`attachments/${safeAttName}`, raw as ArrayBuffer);
        }
        mdContent = mdContent.replaceAll(
          `attachment://${attId}`,
          `${relPrefix}attachments/${safeAttName}`
        );
      }
    }

    zip.file(`${folderPath}/${fileName}`, mdContent);
  }

  return zip;
}

export async function exportMarkdownFolderZip(): Promise<Blob> {
  const zip = await buildMarkdownFolderZip();
  return zip.generateAsync({ type: 'blob' });
}

export async function downloadMarkdownFolderZip(): Promise<void> {
  const blob = await exportMarkdownFolderZip();
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBlobDownload(blob, `supernotes-markdown-${stamp}.zip`);
}

/**
 * Restores a Markdown Folder .zip archive (folders of .md files + attachments/ images)
 * into IndexedDB, rewriting relative attachment links to attachment://<id>.
 */
export async function restoreMarkdownFolderZip(
  zipBlob: Blob
): Promise<RestoreSummary> {
  const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(zipBlob);
  });

  const zip = await JSZip.loadAsync(buf);
  const entries = Object.values(zip.files).filter((f) => !f.dir);
  const now = Date.now();

  // 1. Restore image files under attachments/ first so we can rewrite Markdown links
  const attachmentPathToId = new Map<string, string>();
  const restoredAttachments: Attachment[] = [];

  for (const entry of entries) {
    if (entry.name.includes('..') || entry.name.startsWith('/')) continue;
    if (/^attachments\//i.test(entry.name)) {
      const fileName = entry.name.split('/').pop() || 'image.png';
      const bytes = await entry.async('uint8array');
      const mimeType = inferImageMimeType(fileName, '');
      const blob = new Blob([bytes as BlobPart], { type: mimeType || 'application/octet-stream' });
      const attId = uuidv4();
      restoredAttachments.push({
        id: attId,
        noteId: null,
        projectId: null,
        fileName,
        mimeType: mimeType || 'application/octet-stream',
        fileSize: bytes.length,
        blob,
        checksum: `zip-${bytes.length}`,
        createdAt: now,
        updatedAt: now,
      });
      attachmentPathToId.set(fileName, attId);
      attachmentPathToId.set(entry.name, attId);
    }
  }

  // 2. Restore nested folders & Markdown notes
  const existingFolders = await db.folders.toArray();
  const existingPathMap = buildFolderPathMap(existingFolders);
  const folderByPath = new Map<string, string>(
    Array.from(existingPathMap.entries()).map(([id, p]) => [p.toLowerCase(), id])
  );
  const foldersToAdd: Folder[] = [];
  const notesToAdd: Note[] = [];

  const ensureFolderChain = (segments: string[]): string | null => {
    if (segments.length === 0) return null;
    if (segments.length === 1 && segments[0].toLowerCase() === 'quick-notes') return null;

    let parentId: string | null = null;
    let currentPath = '';
    for (const seg of segments) {
      currentPath = currentPath ? `${currentPath}/${seg}` : seg;
      const key = currentPath.toLowerCase();
      if (folderByPath.has(key)) {
        parentId = folderByPath.get(key)!;
      } else {
        const newId = uuidv4();
        folderByPath.set(key, newId);
        foldersToAdd.push({
          id: newId,
          name: seg,
          parentId,
          projectId: null,
          sortOrder: existingFolders.length + foldersToAdd.length,
          createdAt: now,
          updatedAt: now,
        });
        parentId = newId;
      }
    }
    return parentId;
  };

  // Restore explicit directory entries (including empty subfolders)
  for (const dirEntry of Object.values(zip.files).filter((f) => f.dir)) {
    if (dirEntry.name.includes('..') || dirEntry.name.startsWith('/')) continue;
    const segments = dirEntry.name.split('/').filter(Boolean);
    if (segments.length === 0) continue;
    if (segments[0].toLowerCase() === 'attachments') continue;
    ensureFolderChain(segments);
  }

  for (const entry of entries) {
    if (entry.name.includes('..') || entry.name.startsWith('/')) continue;
    if (!/\.(md|markdown|txt)$/i.test(entry.name)) continue;

    const parts = entry.name.split('/').filter(Boolean);
    const fileName = parts.pop() || 'Untitled.md';
    const folderId = ensureFolderChain(parts);

    let content = await entry.async('string');
    // Rewrite ../attachments/<file>, ../../attachments/<file>, or attachments/<file> to attachment://<id>
    content = content.replace(
      /\((?:\.\.\/)*(attachments\/([^)\s]+))\)/g,
      (_full, fullPath: string, baseFile: string) => {
        const mappedId = attachmentPathToId.get(fullPath) ?? attachmentPathToId.get(baseFile);
        return mappedId ? `(attachment://${mappedId})` : `(${fullPath})`;
      }
    );

    notesToAdd.push({
      id: uuidv4(),
      title: titleFromFilename(fileName),
      content,
      format: 'markdown',
      folderId,
      projectId: null,
      tags: [],
      isPinned: false,
      isFavorite: false,
      isArchived: false,
      deletedAt: null,
      version: 1,
      createdAt: now,
      updatedAt: now,
    });
  }

  await db.transaction('rw', [db.folders, db.notes, db.attachments], async () => {
    if (foldersToAdd.length) await db.folders.bulkAdd(foldersToAdd);
    if (restoredAttachments.length) await db.attachments.bulkAdd(restoredAttachments);
    if (notesToAdd.length) await db.notes.bulkAdd(notesToAdd);
  });

  return {
    importedNotes: notesToAdd.length,
    skippedDuplicates: 0,
    totalRestored: notesToAdd.length + foldersToAdd.length + restoredAttachments.length,
  };
}
