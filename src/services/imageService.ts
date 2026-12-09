export type ImageQualityPreset = 'original' | 'high' | 'optimized';

export const MAX_IMAGE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

export function inferImageMimeType(fileName: string, mimeType: string): string {
  const normalized = mimeType.trim().toLowerCase();
  if (normalized === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_IMAGE_MIMES.has(normalized)) return normalized;

  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'svg') return 'image/svg+xml';
  return normalized;
}

export function isImageFile(file: { name: string; type: string }): boolean {
  return (
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)
  );
}

/**
 * Validates binary magic bytes for PNG, JPEG, GIF, WEBP, or SVG text signature.
 */
export async function validateImageSignature(file: Blob, mimeType: string): Promise<boolean> {
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) return false;
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) return false;

  const slice = file.slice(0, 64);
  const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(slice);
  });
  const bytes = new Uint8Array(buf);

  if (mimeType === 'image/png') {
    return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  }
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/gif') {
    return bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
  }
  if (mimeType === 'image/webp') {
    return (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  if (mimeType === 'image/svg+xml') {
    const text = new TextDecoder().decode(bytes).toLowerCase();
    return text.includes('<svg') || text.includes('<?xml');
  }
  return false;
}

/**
 * Strips <script>, <foreignObject>, and inline event handlers (on*) from SVG markup.
 */
export function sanitizeSvgContent(svgText: string): string {
  return svgText
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

export async function computeBlobChecksum(blob: Blob): Promise<string> {
  const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuf = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `len-${blob.size}`;
}

export async function detectImageDimensions(
  blob: Blob
): Promise<{ width?: number; height?: number }> {
  if (typeof Image === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return {};
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({});
    };
    img.src = url;
  });
}

export async function optimizeImageBlob(
  blob: Blob,
  mimeType: string,
  preset: ImageQualityPreset
): Promise<Blob> {
  if (preset === 'original' || mimeType === 'image/svg+xml' || mimeType === 'image/gif') {
    return blob;
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return blob;
  }

  const quality = preset === 'high' ? 0.88 : 0.72;
  const maxDim = preset === 'high' ? 2400 : 1400;

  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.round((img.naturalWidth || 800) * scale);
      const h = Math.round((img.naturalHeight || 600) * scale);
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(blob);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const outMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        (out) => resolve(out ?? blob),
        outMime,
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(blob);
    };
    img.src = url;
  });
}
