/**
 * Formats a raw JSON string with 2-space indentation, or returns null if invalid.
 */
export function tryFormatJson(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
    return null;
  }
  try {
    const parsed = JSON.parse(trimmed);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return null;
  }
}

/**
 * Formats JSON across a Markdown note: either the entire document if it is raw JSON,
 * or all fenced JSON / JSON-like code blocks inside the note.
 */
export function formatJsonInMarkdown(markdown: string): { formatted: string; changed: boolean } {
  const whole = tryFormatJson(markdown);
  if (whole !== null) {
    return { formatted: whole, changed: whole !== markdown };
  }

  let changed = false;
  const formatted = markdown.replace(
    /```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g,
    (full, lang: string, body: string) => {
      const normalizedLang = lang.trim().toLowerCase();
      if (normalizedLang && normalizedLang !== 'json' && normalizedLang !== 'jsonc') {
        return full;
      }
      const pretty = tryFormatJson(body);
      if (pretty === null) {
        return full;
      }
      const nextLang = normalizedLang || 'json';
      const replacement = `\`\`\`${nextLang}\n${pretty}\n\`\`\``;
      if (replacement !== full) {
        changed = true;
      }
      return replacement;
    }
  );

  return { formatted, changed };
}
