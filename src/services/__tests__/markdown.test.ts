import { describe, expect, it } from 'vitest';
import {
  extractWikiLinks,
  formatJsonSafe,
  preprocessWikiLinks,
  titleFromFilename,
  toggleMarkdownCheckbox,
} from '@/services/markdownService';

describe('Phase 3: markdownService', () => {
  it('extracts and preprocesses [[Wiki Links]] outside code blocks', () => {
    const md = 'See [[Architecture]] and [[API Docs]].\n```ts\n// [[Ignored]]\n```';
    expect(extractWikiLinks(md)).toEqual(['Architecture', 'API Docs']);

    const processed = preprocessWikiLinks(md);
    expect(processed).toContain('[Architecture](wikilink://Architecture)');
    expect(processed).toContain('[API Docs](wikilink://API%20Docs)');
    expect(processed).toContain('// [[Ignored]]');
  });

  it('toggles markdown checkboxes and optionally sorts completed items to bottom', () => {
    const md = '- [ ] Task A\n- [ ] Task B\n- [x] Task C';
    const toggled = toggleMarkdownCheckbox(md, 0, false);
    expect(toggled).toBe('- [x] Task A\n- [ ] Task B\n- [x] Task C');

    const sorted = toggleMarkdownCheckbox(md, 0, true);
    expect(sorted).toBe('- [ ] Task B\n- [x] Task A\n- [x] Task C');

    const withCodeAndEmpty = '```md\n- [ ] ignored\n```\n- [ ]\n1. [ ] Ordered';
    expect(toggleMarkdownCheckbox(withCodeAndEmpty, 0, false)).toBe(
      '```md\n- [ ] ignored\n```\n- [x]\n1. [ ] Ordered'
    );
    expect(toggleMarkdownCheckbox(withCodeAndEmpty, 1, false)).toBe(
      '```md\n- [ ] ignored\n```\n- [ ]\n1. [x] Ordered'
    );
  });

  it('formats valid JSON and rejects invalid JSON', () => {
    expect(formatJsonSafe('{"a":1,"b":[2]}')).toBe('{\n  "a": 1,\n  "b": [\n    2\n  ]\n}');
    expect(formatJsonSafe('{bad json}')).toBeNull();
  });

  it('derives clean titles from filenames', () => {
    expect(titleFromFilename('spring-boot-notes.md')).toBe('spring-boot-notes');
    expect(titleFromFilename('README.markdown')).toBe('README');
  });
});
