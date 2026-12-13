export type RuntimePlatform = 'web' | 'desktop' | 'mobile';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function getRuntimePlatform(): RuntimePlatform {
  if (!isTauriRuntime()) return 'web';
  if (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    return 'mobile';
  }
  return 'desktop';
}

function getExtensionFromName(fileName: string): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function triggerWebBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Saves a Blob using a native Save File dialog in Tauri (Desktop/Mobile)
 * or falls back to standard browser download on Web.
 */
export async function saveBlobCrossPlatform(blob: Blob, fileName: string): Promise<boolean> {
  if (!isTauriRuntime()) {
    triggerWebBlobDownload(blob, fileName);
    return true;
  }

  const [{ save }, { writeFile }] = await Promise.all([
    import('@tauri-apps/plugin-dialog'),
    import('@tauri-apps/plugin-fs'),
  ]);

  const ext = getExtensionFromName(fileName);
  const targetPath = await save({
    defaultPath: fileName,
    filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : undefined,
  });

  if (!targetPath) return false;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  await writeFile(targetPath, bytes);
  return true;
}

/**
 * Picks a folder path in Tauri Desktop (for local iCloud/OneDrive/Dropbox/Syncthing sync).
 */
export async function pickSyncFolder(): Promise<string | null> {
  if (!isTauriRuntime()) return null;
  const { open } = await import('@tauri-apps/plugin-dialog');
  const selected = await open({ directory: true, multiple: false });
  return typeof selected === 'string' ? selected : null;
}

/**
 * Writes a backup Blob directly into a chosen sync folder (Tauri Desktop).
 */
export async function writeBlobToSyncFolder(
  folderPath: string,
  blob: Blob,
  fileName: string
): Promise<string> {
  const { writeFile } = await import('@tauri-apps/plugin-fs');
  const separator = folderPath.includes('\\') ? '\\' : '/';
  const cleanDir = folderPath.replace(/[\\/]+$/, '');
  const fullPath = `${cleanDir}${separator}${fileName}`;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  await writeFile(fullPath, bytes);
  return fullPath;
}

/**
 * Opens a backup file from a local folder or file picker in Tauri and wraps it as a standard File.
 */
export async function openBackupFileTauri(extensions: string[]): Promise<File | null> {
  if (!isTauriRuntime()) return null;
  const [{ open }, { readFile }] = await Promise.all([
    import('@tauri-apps/plugin-dialog'),
    import('@tauri-apps/plugin-fs'),
  ]);
  const selected = await open({
    multiple: false,
    filters: [{ name: 'SuperNotes Backup', extensions }],
  });
  if (typeof selected !== 'string') return null;

  const bytes = await readFile(selected);
  const name = selected.split(/[\\/]/).pop() ?? 'backup';
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([copy.buffer], name);
}

/**
 * Reads native OS file paths dropped from Finder/Explorer in Tauri Desktop
 * and converts them into standard File objects.
 */
export async function readTauriDroppedFiles(paths: string[]): Promise<File[]> {
  if (!isTauriRuntime() || paths.length === 0) return [];
  const { readFile } = await import('@tauri-apps/plugin-fs');
  const files: File[] = [];

  for (const fullPath of paths) {
    try {
      const bytes = await readFile(fullPath);
      const name = fullPath.split(/[\\/]/).pop() ?? 'dropped-file';
      const ext = getExtensionFromName(name);
      const mimeMap: Record<string, string> = {
        png: 'image/png',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        webp: 'image/webp',
        gif: 'image/gif',
        svg: 'image/svg+xml',
        pdf: 'application/pdf',
        md: 'text/markdown',
        txt: 'text/plain',
        zip: 'application/zip',
      };
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      files.push(new File([copy.buffer], name, { type: mimeMap[ext] ?? '' }));
    } catch {
      // Skip directories or unreadable paths
    }
  }
  return files;
}
