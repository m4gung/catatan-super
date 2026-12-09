import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Image as ImageIcon, Link, Upload, X } from 'lucide-react';
import { attachmentRepository } from '@/database/repositories';
import type { ImageQualityPreset } from '@/services/imageService';
import { cn } from '@/utils/cn';

interface ImageInsertModalProps {
  noteId?: string;
  onInsertMarkdown: (snippet: string) => void;
  onClose: () => void;
}

export function ImageInsertModal({ noteId, onInsertMarkdown, onClose }: ImageInsertModalProps) {
  const [tab, setTab] = useState<'upload' | 'gallery' | 'url'>('upload');
  const [quality, setQuality] = useState<ImageQualityPreset>('original');
  const [urlInput, setUrlInput] = useState('');
  const [altInput, setAltInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const attachments = useLiveQuery(() => attachmentRepository.getAll(), []) ?? [];

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    const snippets: string[] = [];
    for (const file of Array.from(files)) {
      try {
        const saved = await attachmentRepository.saveImageFile(file, {
          fileName: file.name,
          mimeType: file.type,
          noteId: noteId ?? null,
          quality,
        });
        snippets.push(`![${saved.fileName}](attachment://${saved.id})`);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid image');
        return;
      }
    }
    if (snippets.length > 0) {
      onInsertMarkdown(`\n${snippets.join('\n')}\n`);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-label="Insert Image"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-stone-900"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3.5 dark:border-stone-800">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold">Insert Image</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-stone-100 px-5 py-2 text-xs dark:border-stone-800">
          {(
            [
              { id: 'upload', label: 'Upload' },
              { id: 'gallery', label: `Gallery (${attachments.length})` },
              { id: 'url', label: 'Image URL' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'rounded-full px-3 py-1 font-medium',
                tab === t.id
                  ? 'bg-amber-500 text-white'
                  : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5 text-xs">
          {error && (
            <div className="mb-3 rounded-lg bg-red-50 p-2.5 text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          {tab === 'upload' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-stone-600 dark:text-stone-300">Compression Quality</span>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as ImageQualityPreset)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 dark:border-stone-700 dark:bg-stone-800"
                >
                  <option value="original">Original</option>
                  <option value="high">High (88%)</option>
                  <option value="optimized">Optimized (72%)</option>
                </select>
              </div>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 p-8 text-center hover:border-amber-400 dark:border-stone-700">
                <Upload className="h-6 w-6 text-amber-500" />
                <span className="mt-2 font-medium text-stone-700 dark:text-stone-200">
                  Choose PNG, JPG, WEBP, GIF, or SVG
                </span>
                <span className="mt-1 text-[11px] text-stone-400">
                  You can also paste (Ctrl/Cmd+V) or drag images directly into the editor.
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  className="hidden"
                  onChange={(e) => void handleFiles(e.target.files)}
                />
              </label>
            </div>
          )}

          {tab === 'gallery' && (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {attachments.length === 0 ? (
                <p className="py-8 text-center text-stone-400">No images in gallery yet.</p>
              ) : (
                attachments.map((att) => (
                  <button
                    key={att.id}
                    type="button"
                    onClick={() => {
                      onInsertMarkdown(`\n![${att.fileName}](attachment://${att.id})\n`);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-stone-200 px-3 py-2 text-left hover:border-amber-400 dark:border-stone-800"
                  >
                    <span className="truncate font-medium">{att.fileName}</span>
                    <span className="text-[11px] text-stone-400">
                      {(att.fileSize / 1024).toFixed(1)} KB
                    </span>
                  </button>
                ))
              )}
            </div>
          )}

          {tab === 'url' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!urlInput.trim()) return;
                onInsertMarkdown(`\n![${altInput.trim() || 'image'}](${urlInput.trim()})\n`);
                onClose();
              }}
              className="space-y-3"
            >
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Note: Remote image URLs require internet access and may expose your IP to the external host.
              </p>
              <input
                type="url"
                required
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/diagram.png"
                className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 dark:border-stone-700 dark:bg-stone-800"
              />
              <input
                type="text"
                value={altInput}
                onChange={(e) => setAltInput(e.target.value)}
                placeholder="Alt description (optional)"
                className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 dark:border-stone-700 dark:bg-stone-800"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 py-2 font-semibold text-white hover:bg-amber-600"
              >
                <Link className="h-3.5 w-3.5" />
                Insert Image URL
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
