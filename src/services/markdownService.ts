export interface WikiLinkMatch {
  title: string;
  raw: string;
}

/**
 * Extracts [[Note Title]] wiki-links from Markdown content, ignoring fenced code blocks.
 */
export function extractWikiLinks(markdown: string): string[] {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, '');
  const matches = new Set<string>();
  const regex = /\[\[([^[\]\n]+?)\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(withoutCode)) !== null) {
    const title = match[1].trim();
    if (title) matches.add(title);
  }
  return Array.from(matches);
}

/**
 * Replaces [[Note Title]] with markdown links [Note Title](wikilink://Note%20Title)
 * outside fenced code blocks so react-markdown can render clickable internal links.
 */
export function preprocessWikiLinks(markdown: string): string {
  const parts = markdown.split(/(```[\s\S]*?```)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // inside fenced code block
      return part.replace(/\[\[([^[\]\n]+?)\]\]/g, (_full, inner: string) => {
        const title = inner.trim();
        return `[${title}](wikilink://${encodeURIComponent(title)})`;
      });
    })
    .join('');
}

/**
 * Toggles a markdown task list checkbox at an exact 0-based line index.
 * Optionally sorts contiguous checked items to the bottom of their list block.
 */
export function toggleMarkdownCheckboxAtLine(
  markdown: string,
  lineIndex: number,
  autoSortCompleted = false
): string {
  const lines = markdown.split(/\r?\n/);
  const taskRegex = /^((?:\s*>\s*)*\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\](?:\s.*)?)$/;
  if (lineIndex < 0 || lineIndex >= lines.length) return markdown;

  const match = lines[lineIndex].match(taskRegex);
  if (!match) return markdown;

  const nextMark = match[2] === ' ' ? 'x' : ' ';
  lines[lineIndex] = `${match[1]}${nextMark}${match[3]}`;

  if (!autoSortCompleted) {
    return lines.join('\n');
  }

  const isTask = (line: string) =>
    /^(?:\s*>\s*)*\s*(?:[-*+]|\d+\.)\s+\[[ xX]\](?:\s.*)?$/.test(line);
  let start = lineIndex;
  while (start > 0 && isTask(lines[start - 1])) start--;
  let end = lineIndex;
  while (end < lines.length - 1 && isTask(lines[end + 1])) end++;

  const block = lines.slice(start, end + 1);
  const unchecked = block.filter((l) => /^\s*(?:[-*+]|\d+\.)\s+\[ \](?:\s.*)?$/.test(l));
  const checked = block.filter((l) => /^\s*(?:[-*+]|\d+\.)\s+\[[xX]\](?:\s.*)?$/.test(l));
  lines.splice(start, block.length, ...unchecked, ...checked);

  return lines.join('\n');
}

/**
 * Toggles the N-th (0-indexed) markdown task list checkbox in content.
 * Optionally sorts contiguous checked items to the bottom of their list block.
 */
export function toggleMarkdownCheckbox(
  markdown: string,
  checkboxIndex: number,
  autoSortCompleted = false
): string {
  const lines = markdown.split(/\r?\n/);
  let currentIdx = 0;
  let toggledLineIdx = -1;
  let inCodeBlock = false;
  const taskRegex = /^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\](?:\s.*)?)$/;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) continue;

    const match = lines[i].match(taskRegex);
    if (match) {
      if (currentIdx === checkboxIndex) {
        const nextMark = match[2] === ' ' ? 'x' : ' ';
        lines[i] = `${match[1]}${nextMark}${match[3]}`;
        toggledLineIdx = i;
        break;
      }
      currentIdx++;
    }
  }

  if (!autoSortCompleted || toggledLineIdx === -1) {
    return lines.join('\n');
  }

  // Find contiguous task block around toggledLineIdx and sort unchecked before checked
  const isTask = (line: string) =>
    /^(?:\s*>\s*)*\s*(?:[-*+]|\d+\.)\s+\[[ xX]\](?:\s.*)?$/.test(line);
  let start = toggledLineIdx;
  while (start > 0 && isTask(lines[start - 1])) start--;
  let end = toggledLineIdx;
  while (end < lines.length - 1 && isTask(lines[end + 1])) end++;

  const block = lines.slice(start, end + 1);
  const unchecked = block.filter((l) => /^\s*(?:[-*+]|\d+\.)\s+\[ \](?:\s.*)?$/.test(l));
  const checked = block.filter((l) => /^\s*(?:[-*+]|\d+\.)\s+\[[xX]\](?:\s.*)?$/.test(l));
  lines.splice(start, block.length, ...unchecked, ...checked);

  return lines.join('\n');
}

/**
 * Formats a JSON string with 2-space indentation. Returns null if invalid JSON.
 */
export function formatJsonSafe(raw: string): string | null {
  try {
    const parsed = JSON.parse(raw);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return null;
  }
}

/**
 * Triggers a browser file download for a Markdown note.
 */
export function downloadMarkdownFile(title: string, content: string): void {
  const safeName = (title.trim() || 'untitled-note')
    .replace(/[<>:"/\\|?*]+/g, '-')
    .replace(/\s+/g, '-');
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Derives a clean note title from an imported .md/.markdown/.txt filename.
 */
export function titleFromFilename(fileName: string): string {
  return fileName.replace(/\.(md|markdown|txt)$/i, '').trim() || 'Imported Note';
}
