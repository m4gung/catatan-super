import { useEffect, useMemo, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Maximize2, X } from 'lucide-react';
import { db } from '@/database/db';
import { cn } from '@/utils/cn';

interface ParsedImageMeta {
  width?: number;
  align: 'left' | 'center' | 'right';
  caption?: string;
}

function parseTitleMeta(title?: string): ParsedImageMeta {
  const meta: ParsedImageMeta = { align: 'left' };
  if (!title) return meta;
  for (const part of title.split(';')) {
    const [k, v] = part.split('=').map((s) => s.trim());
    if (k === 'width' && v && !Number.isNaN(Number(v))) meta.width = Number(v);
    if (k === 'align' && (v === 'left' || v === 'center' || v === 'right')) meta.align = v;
    if (k === 'caption' && v) meta.caption = v;
  }
  if (!title.includes('=') && title.trim()) {
    meta.caption = title.trim();
  }
  return meta;
}

interface MarkdownImageProps {
  src?: string;
  alt?: string;
  title?: string;
  onUpdateImageMeta?: (src: string, nextTitle: string, nextAlt: string) => void;
}

export function MarkdownImage({ src = '', alt = '', title, onUpdateImageMeta }: MarkdownImageProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [showToolbar, setShowToolbar] = useState(false);

  const meta = useMemo(() => parseTitleMeta(title), [title]);
  const [widthInput, setWidthInput] = useState<string>(meta.width ? String(meta.width) : '');
  const [captionInput, setCaptionInput] = useState<string>(meta.caption ?? '');
  const [altInput, setAltInput] = useState<string>(alt);

  const isAttachment = src.startsWith('attachment://');
  const attachmentId = isAttachment ? src.replace('attachment://', '').trim() : null;

  useEffect(() => {
    if (!attachmentId) {
      setObjectUrl(null);
      return;
    }
    let active = true;
    let createdUrl: string | null = null;

    db.attachments.get(attachmentId).then((att) => {
      if (!active || !att || !att.blob) return;
      const raw = att.blob as unknown;
      const blob =
        raw instanceof Blob
          ? raw
          : raw instanceof ArrayBuffer || ArrayBuffer.isView(raw)
            ? new Blob([raw as BlobPart], { type: att.mimeType })
            : null;
      if (blob && typeof URL !== 'undefined' && URL.createObjectURL) {
        createdUrl = URL.createObjectURL(blob);
        setObjectUrl(createdUrl);
      }
    });

    return () => {
      active = false;
      if (createdUrl && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [attachmentId]);

  const resolvedSrc = isAttachment ? objectUrl : src;

  const applyMeta = (nextWidth?: number, nextAlign = meta.align, nextCaption = captionInput, nextAlt = altInput) => {
    if (!onUpdateImageMeta) return;
    const parts: string[] = [];
    if (nextWidth && nextWidth > 0) parts.push(`width=${nextWidth}`);
    if (nextAlign !== 'left') parts.push(`align=${nextAlign}`);
    if (nextCaption.trim()) parts.push(`caption=${nextCaption.trim()}`);
    onUpdateImageMeta(src, parts.join(';'), nextAlt);
  };

  if (!resolvedSrc) {
    return (
      <span className="inline-block rounded-lg border border-dashed border-stone-300 px-3 py-2 text-xs text-stone-400">
        {isAttachment ? `Missing attachment (${attachmentId})` : 'Invalid image'}
      </span>
    );
  }

  return (
    <span
      className={cn(
        'group relative my-4 block',
        meta.align === 'center' && 'flex flex-col items-center text-center',
        meta.align === 'right' && 'flex flex-col items-end text-right'
      )}
      onMouseEnter={() => setShowToolbar(true)}
      onMouseLeave={() => setShowToolbar(false)}
    >
      <span className="relative inline-block max-w-full">
        <img
          src={resolvedSrc}
          alt={alt}
          loading="lazy"
          style={meta.width ? { width: `${meta.width}px` } : undefined}
          onClick={() => setLightboxOpen(true)}
          className="max-h-[540px] max-w-full cursor-zoom-in rounded-xl border border-stone-200 object-contain shadow-xs dark:border-stone-800"
        />

        {showToolbar && onUpdateImageMeta && (
          <span className="no-print absolute top-2 right-2 flex items-center gap-1 rounded-lg border border-stone-200 bg-white/95 p-1 text-xs shadow-md backdrop-blur-xs dark:border-stone-700 dark:bg-stone-900/95">
            <button
              type="button"
              title="Align left"
              onClick={() => applyMeta(meta.width, 'left')}
              className={cn('rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800', meta.align === 'left' && 'text-amber-500')}
            >
              <AlignLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Align center"
              onClick={() => applyMeta(meta.width, 'center')}
              className={cn('rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800', meta.align === 'center' && 'text-amber-500')}
            >
              <AlignCenter className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Align right"
              onClick={() => applyMeta(meta.width, 'right')}
              className={cn('rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800', meta.align === 'right' && 'text-amber-500')}
            >
              <AlignRight className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              min={60}
              max={1200}
              placeholder="px"
              value={widthInput}
              onChange={(e) => setWidthInput(e.target.value)}
              onBlur={() => applyMeta(widthInput ? Number(widthInput) : undefined)}
              className="w-14 rounded border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[11px] dark:border-stone-700 dark:bg-stone-800"
            />
            <button
              type="button"
              title="Full-size preview"
              onClick={() => setLightboxOpen(true)}
              className="rounded p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </span>
        )}
      </span>

      {meta.caption && (
        <span className="mt-1.5 block text-xs text-stone-500 italic dark:text-stone-400">
          {meta.caption}
        </span>
      )}

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 p-6 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label="Close image preview"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={resolvedSrc}
            alt={alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[75vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
          />
          {onUpdateImageMeta && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-stone-900/90 p-3 text-xs text-white"
            >
              <input
                type="text"
                value={altInput}
                onChange={(e) => setAltInput(e.target.value)}
                placeholder="Alt text"
                className="rounded border border-stone-700 bg-stone-800 px-2 py-1 text-xs"
              />
              <input
                type="text"
                value={captionInput}
                onChange={(e) => setCaptionInput(e.target.value)}
                placeholder="Caption"
                className="rounded border border-stone-700 bg-stone-800 px-2 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  applyMeta(widthInput ? Number(widthInput) : undefined, meta.align, captionInput, altInput);
                  setLightboxOpen(false);
                }}
                className="rounded-lg bg-amber-500 px-3 py-1 font-semibold text-white hover:bg-amber-600"
              >
                Save Metadata
              </button>
            </div>
          )}
        </div>
      )}
    </span>
  );
}
