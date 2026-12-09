import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy, Grid, Image as ImageIcon, List, Search, Trash2, Upload } from 'lucide-react';
import { attachmentRepository } from '@/database/repositories';
import type { ImageQualityPreset } from '@/services/imageService';
import { cn } from '@/utils/cn';
import type { Attachment } from '@/types/entities';

function AttachmentThumb({ attachment }: { attachment: Attachment }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!(attachment.blob instanceof Blob) || !URL.createObjectURL) return;
    const objectUrl = URL.createObjectURL(attachment.blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [attachment.blob]);

  if (!url) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-stone-100 text-stone-400 dark:bg-stone-800">
        <ImageIcon className="h-6 w-6" />
      </div>
    );
  }
  return <img src={url} alt={attachment.fileName} loading="lazy" className="h-full w-full object-cover" />;
}

export function ImageGalleryView() {
  const attachments = useLiveQuery(() => attachmentRepository.getAll(), []) ?? [];
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [quality, setQuality] = useState<ImageQualityPreset>('original');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attachments.filter((a) => {
      if (typeFilter !== 'all' && a.mimeType !== typeFilter) return false;
      if (!q) return true;
      return a.fileName.toLowerCase().includes(q);
    });
  }, [attachments, search, typeFilter]);

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    let count = 0;
    for (const file of Array.from(files)) {
      try {
        await attachmentRepository.saveImageFile(file, {
          fileName: file.name,
          mimeType: file.type,
          quality,
        });
        count++;
      } catch (err) {
        setStatusMsg(err instanceof Error ? err.message : 'Failed to upload image');
      }
    }
    if (count > 0) setStatusMsg(`Uploaded ${count} image(s) to IndexedDB.`);
  };

  const handleDelete = async (att: Attachment) => {
    const refs = await attachmentRepository.findReferencingNotes(att.id);
    if (
      refs.length > 0 &&
      !window.confirm(
        `"${att.fileName}" is referenced in ${refs.length} note(s). Delete anyway?`
      )
    ) {
      return;
    }
    await attachmentRepository.delete(att.id);
    setStatusMsg(`Deleted ${att.fileName}.`);
  };

  return (
    <main className="flex-1 overflow-y-auto bg-stone-50/50 p-6 md:p-8 dark:bg-stone-950">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ImageIcon className="h-5 w-5 text-amber-500" />
            <div>
              <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">
                Image Gallery ({attachments.length})
              </h1>
              <p className="text-xs text-stone-500">
                Stored as Blobs in IndexedDB without bloating Markdown text.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Image quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value as ImageQualityPreset)}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-900"
            >
              <option value="original">Original Quality</option>
              <option value="high">High Quality</option>
              <option value="optimized">Optimized</option>
            </select>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600">
              <Upload className="h-3.5 w-3.5" />
              Upload Images
              <input
                type="file"
                multiple
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  void handleUpload(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative max-w-xs flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search attachments..."
                className="w-full rounded-lg border border-stone-200 bg-white py-1.5 pl-8 pr-3 text-xs dark:border-stone-800 dark:bg-stone-900"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs dark:border-stone-800 dark:bg-stone-900"
            >
              <option value="all">All Types</option>
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPEG</option>
              <option value="image/webp">WEBP</option>
              <option value="image/gif">GIF</option>
              <option value="image/svg+xml">SVG</option>
            </select>
          </div>

          <div className="flex rounded-lg border border-stone-200 bg-white p-0.5 dark:border-stone-800 dark:bg-stone-900">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={cn('rounded p-1.5', viewMode === 'grid' && 'bg-amber-500/15 text-amber-600')}
            >
              <Grid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={cn('rounded p-1.5', viewMode === 'list' && 'bg-amber-500/15 text-amber-600')}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {statusMsg && (
          <p className="text-xs font-medium text-amber-600 dark:text-amber-400">{statusMsg}</p>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 p-12 text-center text-sm text-stone-400 dark:border-stone-800">
            No images stored yet. Paste into a note, drag & drop, or upload above.
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {filtered.map((att) => (
              <div
                key={att.id}
                className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="h-36 w-full overflow-hidden">
                  <AttachmentThumb attachment={att} />
                </div>
                <div className="p-2.5 text-xs">
                  <div className="truncate font-semibold text-stone-800 dark:text-stone-200">
                    {att.fileName}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-400">
                    {(att.fileSize / 1024).toFixed(1)} KB
                    {att.width && att.height ? ` · ${att.width}×${att.height}` : ''}
                  </div>
                  <div className="mt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(`![${att.fileName}](attachment://${att.id})`);
                        setStatusMsg(`Copied Markdown reference for ${att.fileName}`);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 hover:underline"
                    >
                      <Copy className="h-3 w-3" />
                      Copy Ref
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${att.fileName}`}
                      onClick={() => void handleDelete(att)}
                      className="rounded p-1 text-stone-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3 text-xs dark:border-stone-800 dark:bg-stone-900"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 overflow-hidden rounded-lg">
                    <AttachmentThumb attachment={att} />
                  </div>
                  <div>
                    <div className="font-semibold text-stone-800 dark:text-stone-200">
                      {att.fileName}
                    </div>
                    <div className="text-[11px] text-stone-400">
                      {att.mimeType} · {(att.fileSize / 1024).toFixed(1)} KB
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(`![${att.fileName}](attachment://${att.id})`);
                      setStatusMsg(`Copied Markdown reference for ${att.fileName}`);
                    }}
                    className="rounded-lg border border-stone-200 px-2.5 py-1 hover:bg-stone-100 dark:border-stone-700"
                  >
                    Copy Ref
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(att)}
                    className="rounded p-1 text-stone-400 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
