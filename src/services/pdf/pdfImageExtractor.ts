import type { PDFPageProxy } from 'pdfjs-dist';

export interface ExtractedPdfImage {
  pageNum: number;
  fileName: string;
  blob: Blob;
  width: number;
  height: number;
}

export async function extractPageImages(
  page: PDFPageProxy,
  pageNum: number
): Promise<ExtractedPdfImage[]> {
  if (typeof document === 'undefined') return [];
  const results: ExtractedPdfImage[] = [];

  try {
    const { OPS } = await import('pdfjs-dist');
    const opList = await page.getOperatorList();
    const seen = new Set<string>();

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      if (fn !== OPS.paintImageXObject && fn !== OPS.paintInlineImageXObject) continue;

      const arg = opList.argsArray[i]?.[0];
      if (!arg) continue;

      const imgObj =
        typeof arg === 'string'
          ? (page.objs.has(arg) ? page.objs.get(arg) : null)
          : arg;

      if (!imgObj || typeof imgObj !== 'object') continue;
      const key = typeof arg === 'string' ? arg : `inline-${pageNum}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const width = Number((imgObj as { width?: number }).width ?? 0);
      const height = Number((imgObj as { height?: number }).height ?? 0);
      const data = (imgObj as { data?: Uint8ClampedArray | Uint8Array }).data;
      if (!width || !height || !data) continue;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      const imageData = ctx.createImageData(width, height);
      if (data.length === width * height * 4) {
        imageData.data.set(data);
      } else if (data.length === width * height * 3) {
        for (let p = 0, q = 0; p < data.length; p += 3, q += 4) {
          imageData.data[q] = data[p];
          imageData.data[q + 1] = data[p + 1];
          imageData.data[q + 2] = data[p + 2];
          imageData.data[q + 3] = 255;
        }
      } else {
        continue;
      }

      ctx.putImageData(imageData, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob) {
        results.push({
          pageNum,
          fileName: `pdf-page-${pageNum}-img-${results.length + 1}.png`,
          blob,
          width,
          height,
        });
      }
    }
  } catch {
    // Non-fatal: some PDFs use unsupported XObject encodings
  }

  return results;
}

export async function renderPdfPageToCanvas(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  scale = 1.4
): Promise<void> {
  const viewport = page.getViewport({ scale });
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  await page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  }).promise;
}
