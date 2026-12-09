export type InlineRunNode =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'strike'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; text: string; url: string };

export interface ListItemNode {
  ordered: boolean;
  checked?: boolean;
  level: number;
  runs: InlineRunNode[];
}

export type DocumentBlockNode =
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; text: string; runs: InlineRunNode[] }
  | { type: 'paragraph'; runs: InlineRunNode[] }
  | { type: 'list'; items: ListItemNode[] }
  | { type: 'table'; headers: string[]; alignments: ('left' | 'center' | 'right')[]; rows: string[][] }
  | { type: 'code'; language: string; code: string }
  | { type: 'diagram'; diagramType: 'mermaid' | 'plantuml'; source: string }
  | { type: 'image'; src: string; alt: string; width?: number; align: 'left' | 'center' | 'right'; caption?: string }
  | { type: 'blockquote'; runs: InlineRunNode[] }
  | { type: 'math'; expression: string }
  | { type: 'hr' }
  | { type: 'pageBreak' };

export function parseInlineRunsAst(text: string): InlineRunNode[] {
  const runs: InlineRunNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ type: 'text', value: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      runs.push({ type: 'bold', value: token.slice(2, -2) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      runs.push({ type: 'italic', value: token.slice(1, -1) });
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      runs.push({ type: 'strike', value: token.slice(2, -2) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      runs.push({ type: 'code', value: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        runs.push({ type: 'link', text: linkMatch[1], url: linkMatch[2] });
      } else {
        runs.push({ type: 'text', value: token });
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    runs.push({ type: 'text', value: text.slice(lastIndex) });
  }
  return runs.length > 0 ? runs : [{ type: 'text', value: text }];
}

function parseImageTitleMeta(title?: string): {
  width?: number;
  align: 'left' | 'center' | 'right';
  caption?: string;
} {
  const meta: { width?: number; align: 'left' | 'center' | 'right'; caption?: string } = {
    align: 'left',
  };
  if (!title) return meta;
  for (const part of title.split(';')) {
    const [k, v] = part.split('=').map((s) => s.trim());
    if (k === 'width' && v && !Number.isNaN(Number(v))) meta.width = Number(v);
    if (k === 'align' && (v === 'left' || v === 'center' || v === 'right')) meta.align = v;
    if (k === 'caption' && v) meta.caption = v;
  }
  if (!title.includes('=') && title.trim()) meta.caption = title.trim();
  return meta;
}

export function parseMarkdownToDocumentAst(markdown: string): DocumentBlockNode[] {
  const blocks: DocumentBlockNode[] = [];
  const lines = markdown.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Explicit page break comment or \pagebreak
    if (trimmed === '<!-- pagebreak -->' || trimmed === '\\pagebreak') {
      blocks.push({ type: 'pageBreak' });
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Display math $$ ... $$
    if (trimmed.startsWith('$$')) {
      if (trimmed.endsWith('$$') && trimmed.length > 4) {
        blocks.push({ type: 'math', expression: trimmed.slice(2, -2).trim() });
        i++;
        continue;
      }
      const mathLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().endsWith('$$')) {
        mathLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: 'math', expression: mathLines.join('\n').trim() });
      continue;
    }

    // Fenced code / diagram block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim().toLowerCase();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      const source = codeLines.join('\n');
      if (lang === 'mermaid') {
        blocks.push({ type: 'diagram', diagramType: 'mermaid', source: source.trim() });
      } else if (lang === 'plantuml' || lang === 'puml') {
        blocks.push({ type: 'diagram', diagramType: 'plantuml', source: source.trim() });
      } else {
        blocks.push({ type: 'code', language: lang || 'text', code: source });
      }
      continue;
    }

    // Headings H1-H6
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(6, headingMatch[1].length) as 1 | 2 | 3 | 4 | 5 | 6;
      const text = headingMatch[2].trim();
      blocks.push({ type: 'heading', level, text, runs: parseInlineRunsAst(text) });
      i++;
      continue;
    }

    // GFM Table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      /^\|[\s:|-]+\|/.test(lines[i + 1].trim())
    ) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i++;
      }
      const splitRow = (r: string) =>
        r
          .split('|')
          .slice(1, -1)
          .map((c) => c.trim());

      const headers = splitRow(tableLines[0]);
      const alignCells = splitRow(tableLines[1]);
      const alignments = alignCells.map((c) => {
        if (c.startsWith(':') && c.endsWith(':')) return 'center' as const;
        if (c.endsWith(':')) return 'right' as const;
        return 'left' as const;
      });
      const rows = tableLines.slice(2).map(splitRow);
      blocks.push({ type: 'table', headers, alignments, rows });
      continue;
    }

    // Standalone Image ![alt](src "title")
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (imgMatch) {
      const meta = parseImageTitleMeta(imgMatch[3]);
      blocks.push({
        type: 'image',
        alt: imgMatch[1],
        src: imgMatch[2],
        width: meta.width,
        align: meta.align,
        caption: meta.caption,
      });
      i++;
      continue;
    }

    // Lists (unordered, ordered, checklists, nested)
    const isListLine = (l: string) =>
      /^\s*(?:[-*+]|\d+\.)\s+/.test(l);
    if (isListLine(line)) {
      const items: ListItemNode[] = [];
      while (i < lines.length && isListLine(lines[i])) {
        const l = lines[i];
        const indentMatch = l.match(/^(\s*)/);
        const level = Math.min(4, Math.floor((indentMatch?.[1].length ?? 0) / 2));
        const taskMatch = l.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.+)$/);
        if (taskMatch) {
          items.push({
            ordered: false,
            checked: taskMatch[1].toLowerCase() === 'x',
            level,
            runs: parseInlineRunsAst(taskMatch[2]),
          });
        } else {
          const orderedMatch = l.match(/^\s*\d+\.\s+(.+)$/);
          if (orderedMatch) {
            items.push({
              ordered: true,
              level,
              runs: parseInlineRunsAst(orderedMatch[1]),
            });
          } else {
            const bulletMatch = l.match(/^\s*[-*+]\s+(.+)$/);
            items.push({
              ordered: false,
              level,
              runs: parseInlineRunsAst(bulletMatch?.[1] ?? l.trim()),
            });
          }
        }
        i++;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push({
        type: 'blockquote',
        runs: parseInlineRunsAst(quoteLines.join(' ')),
      });
      continue;
    }

    // Paragraph
    blocks.push({ type: 'paragraph', runs: parseInlineRunsAst(trimmed) });
    i++;
  }

  return blocks;
}
