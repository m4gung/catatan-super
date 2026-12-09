import { formatLineAsMarkdown, type PdfLine } from './pdfLayoutAnalyzer';

export interface TableDetectionResult {
  markdownBlocks: string[];
  tableCount: number;
  warnings: string[];
}

function isTableCandidate(line: PdfLine): boolean {
  return line.segments.length >= 2;
}

function buildMarkdownTable(rows: PdfLine[]): { markdown: string; uncertain: boolean } {
  // Cluster column X positions across all rows
  const colPositions: number[] = [];
  for (const row of rows) {
    for (const seg of row.segments) {
      const existing = colPositions.find((x) => Math.abs(x - seg.x) <= 22);
      if (existing === undefined) {
        colPositions.push(seg.x);
      }
    }
  }
  colPositions.sort((a, b) => a - b);

  const colCount = Math.max(2, colPositions.length);
  const grid: string[][] = rows.map((row) => {
    const cells = Array.from({ length: colCount }, () => '');
    for (const seg of row.segments) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < colPositions.length; c++) {
        const d = Math.abs(colPositions[c] - seg.x);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      cells[bestIdx] = cells[bestIdx] ? `${cells[bestIdx]} ${seg.text}` : seg.text;
    }
    return cells.map((c) => c.replace(/\|/g, '\\|').trim());
  });

  const header = `| ${grid[0].join(' | ')} |`;
  const sep = `| ${grid[0].map(() => ':---').join(' | ')} |`;
  const body = grid.slice(1).map((r) => `| ${r.join(' | ')} |`);

  const uncertain = colCount > 7;
  return {
    markdown: [header, sep, ...body].join('\n'),
    uncertain,
  };
}

/**
 * Detects multi-column tabular regions in PDF lines and reconstructs them as Markdown tables
 * instead of merging cells into plain paragraphs.
 */
export function reconstructPageBlocks(
  lines: PdfLine[],
  bodyFontSize: number
): TableDetectionResult {
  const markdownBlocks: string[] = [];
  const warnings: string[] = [];
  let tableCount = 0;
  let i = 0;

  while (i < lines.length) {
    if (isTableCandidate(lines[i])) {
      let end = i + 1;
      while (end < lines.length && isTableCandidate(lines[end])) {
        end++;
      }

      if (end - i >= 2) {
        const tableRows = lines.slice(i, end);
        const { markdown, uncertain } = buildMarkdownTable(tableRows);
        markdownBlocks.push(markdown);
        tableCount++;
        if (uncertain) {
          warnings.push('Complex wide table detected; verify column alignment against Original PDF.');
        }
        i = end;
        continue;
      }
    }

    const formatted = formatLineAsMarkdown(lines[i], bodyFontSize);
    if (formatted) markdownBlocks.push(formatted);
    i++;
  }

  return { markdownBlocks, tableCount, warnings };
}
