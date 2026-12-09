export interface RawPdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontName?: string;
}

export interface PdfLineSegment {
  text: string;
  x: number;
  endX: number;
  fontSize: number;
  isBold: boolean;
}

export interface PdfLine {
  y: number;
  segments: PdfLineSegment[];
  text: string;
  avgFontSize: number;
  isBold: boolean;
  minX: number;
}

/**
 * Splits items into left/right columns if a clear vertical gutter exists near page center.
 */
export function splitIntoColumns(
  items: RawPdfTextItem[],
  pageWidth: number
): RawPdfTextItem[][] {
  if (items.length < 12 || pageWidth <= 0) return [items];

  const midLeft = pageWidth * 0.42;
  const midRight = pageWidth * 0.58;

  const crossing = items.filter(
    (it) => it.str.trim() && it.x < midRight && it.x + it.width > midLeft
  );
  const leftItems = items.filter((it) => it.x + it.width <= midLeft);
  const rightItems = items.filter((it) => it.x >= midRight);

  if (
    crossing.length <= items.length * 0.08 &&
    leftItems.length >= 5 &&
    rightItems.length >= 5
  ) {
    return [leftItems, rightItems];
  }
  return [items];
}

/**
 * Groups PDF text items into reading-order lines (top-to-bottom, left-to-right),
 * preserving horizontal segment gaps for table detection.
 */
export function groupItemsIntoLines(items: RawPdfTextItem[]): PdfLine[] {
  const nonEmpty = items.filter((it) => it.str.trim().length > 0);
  if (nonEmpty.length === 0) return [];

  // PDF Y-axis grows upward; sort descending for top-to-bottom reading order
  const sorted = [...nonEmpty].sort((a, b) => b.y - a.y || a.x - b.x);
  const rawGroups: RawPdfTextItem[][] = [];

  for (const item of sorted) {
    const lastGroup = rawGroups[rawGroups.length - 1];
    if (lastGroup && Math.abs(lastGroup[0].y - item.y) <= 4.5) {
      lastGroup.push(item);
    } else {
      rawGroups.push([item]);
    }
  }

  return rawGroups.map((group) => {
    const ordered = [...group].sort((a, b) => a.x - b.x);
    const segments: PdfLineSegment[] = [];

    for (const item of ordered) {
      const fontSize = Math.max(6, Math.round(item.height || 11));
      const isBold = /bold|black|heavy|semibold/i.test(item.fontName ?? '');
      const prev = segments[segments.length - 1];
      const gap = prev ? item.x - prev.endX : 0;

      if (prev && gap < 14) {
        prev.text += (gap > 2.5 ? ' ' : '') + item.str;
        prev.endX = Math.max(prev.endX, item.x + item.width);
      } else {
        segments.push({
          text: item.str.trim(),
          x: item.x,
          endX: item.x + item.width,
          fontSize,
          isBold,
        });
      }
    }

    const totalSize = segments.reduce((acc, s) => acc + s.fontSize, 0);
    return {
      y: ordered[0].y,
      segments,
      text: segments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(),
      avgFontSize: totalSize / Math.max(1, segments.length),
      isBold: segments.every((s) => s.isBold),
      minX: ordered[0].x,
    };
  });
}

export function computeBodyFontSize(lines: PdfLine[]): number {
  if (lines.length === 0) return 11;
  const sizes = lines.map((l) => Math.round(l.avgFontSize)).sort((a, b) => a - b);
  return sizes[Math.floor(sizes.length / 2)] || 11;
}

export function formatLineAsMarkdown(line: PdfLine, bodyFontSize: number): string {
  const text = line.text.trim();
  if (!text) return '';

  const ratio = line.avgFontSize / Math.max(8, bodyFontSize);
  if (ratio >= 1.65 && text.length < 120) return `# ${text}`;
  if (ratio >= 1.32 && text.length < 140) return `## ${text}`;
  if ((ratio >= 1.15 || (line.isBold && text.length < 90)) && !/[.:;]$/.test(text)) {
    return `### ${text}`;
  }

  // Bullet or numbered lists
  if (/^[•●▪◦-]\s+/.test(text)) {
    return `- ${text.replace(/^[•●▪◦-]\s+/, '')}`;
  }
  if (/^\d+[.)]\s+/.test(text)) {
    return text.replace(/^(\d+)\)\s+/, '$1. ');
  }

  return text;
}
