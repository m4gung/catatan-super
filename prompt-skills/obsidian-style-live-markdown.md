# ROLE
Act as a Senior Frontend Engineer and Rich Text Editor Architect.

Implement an Obsidian-style Live Markdown Transformation system inside SuperNotes Rich Text Editor.

## 1. MAIN OBJECTIVE

Users must be able to type Markdown syntax directly inside Rich Text Mode and have it automatically transformed into the corresponding visual formatting.

Example:

User types:
`## My Heading`

After pressing Space or Enter, transform it into an actual Heading 2 node, not merely styled text.

This must work without switching to Markdown Mode.

## 2. EDITOR ARCHITECTURE

- Inspect the existing editor implementation before making changes.
- Preserve the existing editor architecture and document format whenever possible.
- If using Tiptap, implement custom InputRules, extensions, keyboard shortcuts, and ProseMirror plugins.
- If using another editor, use its native transaction/input-rule mechanism.
- Do not implement fragile DOM manipulation.
- Maintain a canonical document model that supports Rich Text and Markdown serialization.

## 3. LIVE MARKDOWN SHORTCUTS

Implement:

### Headings
- `# ` → Heading 1
- `## ` → Heading 2
- `### ` → Heading 3
- `#### ` → Heading 4
- `##### ` → Heading 5
- `###### ` → Heading 6

### Inline formatting
- `**text**` → Bold
- `__text__` → Bold
- `*text*` → Italic
- `_text_` → Italic
- `~~text~~` → Strikethrough
- `` `code` `` → Inline code

### Lists
- `- ` → Bullet list
- `* ` → Bullet list
- `+ ` → Bullet list
- `1. ` → Ordered list
- `- [ ] ` → Unchecked task
- `- [x] ` → Checked task

### Other blocks
- `> ` → Blockquote
- `---` → Horizontal rule
- Triple backticks → Code block
- Triple backticks followed by language → Syntax-highlighted code block
- Markdown links → Link marks
- Markdown image syntax → Image node, with safe URL validation

### Tables
Support Markdown table syntax and convert it into editable table nodes.
Do not create a table prematurely while the user is still typing an incomplete table.

## 4. OBSIDIAN-STYLE INTERACTION

Implement:
- Live transformation while typing.
- Cursor preservation after transformation.
- Undo/redo compatibility.
- Smart Enter and Backspace behavior.
- Auto-pairing for brackets, parentheses, quotes, and backticks.
- Configurable shortcut behavior.
- Slash command menu triggered by `/`.
- Keyboard navigation in slash menu.
- Escape to close suggestions.
- Paste Markdown and convert it to Rich Text.
- Drag and drop Markdown content where supported.

## 5. RICH TEXT AND MARKDOWN COMPATIBILITY

Both editor modes must operate on the same underlying document content.

Requirements:
- Rich Text to Markdown serialization.
- Markdown to Rich Text parsing.
- Preserve headings, paragraphs, lists, checklists, tables, links, images, code blocks, blockquotes, and supported custom nodes.
- Preserve unsupported Markdown constructs where feasible instead of silently deleting them.
- Avoid unnecessary document changes during mode switching.
- Maintain stable document IDs and metadata.

## 6. ADVANCED FEATURES

Integrate with existing SuperNotes modules:
- Mermaid diagrams.
- PlantUML diagrams.
- Math formulas.
- Images and attachments.
- Internal links `[[Note Name]]`.
- Code snippets.
- Tables.
- Callout/admonition blocks.

Do not let Markdown shortcuts conflict with existing math, diagram, or internal-link syntax.

## 7. SETTINGS

Add editor settings:
- Enable/disable Markdown shortcuts.
- Transformation trigger: Space, Enter, or both.
- Enable/disable automatic pairing.
- Enable/disable slash commands.
- Configure supported shortcuts.
- Choose whether pasted Markdown is automatically converted.

## 8. PERFORMANCE AND ACCESSIBILITY

- Avoid full-document re-rendering on every keystroke.
- Keep transformations transaction-based.
- Preserve selection and cursor position.
- Support large documents.
- Ensure keyboard and screen-reader accessibility.
- Work offline.
- Do not require AI or cloud services.

## 9. TESTING

Create automated tests for:
- Every Markdown shortcut.
- Cursor positioning after transformation.
- Undo/redo.
- Nested lists.
- Task list state.
- Code block language detection.
- Paste conversion.
- Rich Text ↔ Markdown round-trip.
- Existing internal links and diagram nodes.
- Large document performance.
- Mobile keyboard behavior.

## 10. ACCEPTANCE CRITERIA

The implementation is complete only when:

1. Typing `## Judulnya` followed by Space produces a real Heading 2 node.
2. Typing `**teks**` produces bold text.
3. Typing `- [ ] Tugas` creates an interactive checklist.
4. Markdown shortcuts work directly in Rich Text Mode.
5. Cursor position remains correct after every transformation.
6. Undo and redo work correctly.
7. Switching between Rich Text and Markdown does not lose content.
8. The editor remains fully usable offline.
9. No existing SuperNotes features are broken.

## IMPLEMENTATION RULE

First inspect the existing codebase and editor architecture. Report the current editor technology, document schema, and relevant components.

Then implement this feature incrementally using the existing architecture. Do not rebuild the editor from scratch unless there is a documented technical reason.

Do not create mock functionality, dead buttons, or placeholder transformations. Implement working behavior and tests.