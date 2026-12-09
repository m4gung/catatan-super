# ROLE
Act as a Senior Rich Text Editor Engineer specializing in Apple Notes-style nested lists and advanced document editing.

# OBJECTIVE
Implement a complete multilevel list system in SuperNotes Rich Text Editor, providing an interaction experience comparable to Apple Notes, with additional flexibility.

The feature must work in Rich Text Mode and remain compatible with Markdown Mode.

## 1. LIST TYPES

Support:
- Unordered bullet lists.
- Ordered numbered lists.
- Alphabetical lists (a, b, c).
- Roman numeral lists (i, ii, iii).
- Interactive task/checklists.
- Nested combinations of different list types.

## 2. MULTILEVEL NESTING

Allow users to create unlimited practical nesting levels.

Example:

- Main item
  - Sub-item
    - Sub-sub-item
      - Fourth-level item

Requirements:
- Each level must maintain its own list structure.
- Support different list types at different levels.
- Preserve nesting when switching editor modes.
- Correctly serialize nested structures into Markdown.
- Do not flatten nested lists during export or import.

## 3. KEYBOARD INTERACTIONS

Implement:

- Enter: Create the next item at the current level.
- Enter on an empty item: Exit the current list level appropriately.
- Tab: Indent the current item.
- Shift + Tab: Outdent the current item.
- Backspace on an empty item: Remove the list formatting or move to the parent level.
- Support configurable keyboard shortcuts.
- Prevent browser focus navigation from interfering with list indentation when the editor has focus.

On mobile:
- Provide accessible toolbar actions for indent and outdent.
- Do not rely exclusively on Tab because mobile keyboards may not provide it.

## 4. LIST TOOLBAR

Add a list toolbar with:
- Bullet list.
- Numbered list.
- Checklist.
- Alphabetical list.
- Roman numeral list.
- Indent.
- Outdent.
- Change marker style.
- Convert list type.
- Restart numbering.

Show active formatting state correctly.

## 5. CHECKLIST BEHAVIOR

Implement interactive checkboxes:
- Toggle completed/uncompleted.
- Preserve completion state after reload.
- Support nested checklists.
- Allow text formatting inside checklist items.
- Optional completed-item styling.
- Optional move completed items to bottom.
- Do not automatically delete completed tasks.

## 6. DRAG AND DROP

Support:
- Reordering list items.
- Moving an item into another item as a sub-item.
- Moving an item out of a nested level.
- Moving entire nested subtrees.
- Preserving child items when their parent is moved.
- Prevent invalid circular or recursive nesting.

## 7. MARKDOWN COMPATIBILITY

Support:
- `- Item`
- `* Item`
- `1. Item`
- `- [ ] Task`
- `- [x] Completed task`

Convert Markdown list syntax into the corresponding Rich Text list structures.

When exporting:
- Preserve nested indentation.
- Preserve ordered list numbering.
- Preserve checklist state.
- Preserve mixed list types where the Markdown format supports them.
- Do not silently discard unsupported list metadata.

## 8. EDITOR ARCHITECTURE

- Inspect the existing editor and document schema first.
- If the editor uses Tiptap/ProseMirror, implement proper list nodes and keyboard commands using its extension architecture.
- Avoid direct DOM manipulation.
- Preserve selection and cursor position.
- Ensure undo/redo works correctly.
- Avoid unnecessary full-document re-rendering.
- Keep list operations transaction-based.

## 9. RESPONSIVE DESIGN

Desktop:
- Keyboard shortcuts.
- Toolbar controls.
- Drag-and-drop.

Mobile:
- Touch-friendly indent/outdent controls.
- Comfortable checkbox interaction.
- Responsive nested indentation.
- Prevent excessive horizontal overflow.

## 10. TESTING

Test:
- Five or more nested levels.
- Mixed bullet and numbered lists.
- Nested checklists.
- Enter and Backspace behavior.
- Tab and Shift + Tab.
- Drag-and-drop subtree movement.
- Copy-paste.
- Markdown import/export.
- Rich Text and Markdown switching.
- Undo/redo.
- Mobile interactions.

## 11. ACCEPTANCE CRITERIA

The feature is complete only when:
1. Users can create nested bullets and numbered lists.
2. Users can indent and outdent using keyboard shortcuts.
3. Users can combine different list types at different levels.
4. Nested checklists remain interactive.
5. Moving a parent item preserves all its descendants.
6. Markdown import/export preserves list hierarchy.
7. The feature works offline.
8. Existing editor features remain functional.

## IMPLEMENTATION RULE
Inspect the current codebase before implementation. Reuse the existing editor architecture and document schema whenever possible.

Implement real functionality, not visual mockups or placeholder buttons. Include automated tests and document any limitations.