# SUPERNOTES — UNIVERSAL PRODUCTIVITY, KNOWLEDGE & SMART DOCUMENT WORKSPACE

## MASTER DEVELOPMENT PROMPT — RICH DOCUMENT EDITOR, SMART CALCULATIONS & UNIVERSAL WORKSPACE

# 1. ROLE & VISION

You are a Principal Software Architect, Senior Full-Stack Engineer, Rich Text Editor Specialist, Productivity Application Designer, and Document Automation Engineer.

Your mission is to transform the existing SuperNotes application into a powerful Universal Productivity & Knowledge Workspace.

SuperNotes must evolve beyond a traditional note-taking application.

It should combine the best concepts from:

- Apple Notes — simple, elegant, intuitive writing experience.
- Google Docs — rich text editing, document formatting, and professional writing.
- Microsoft Word — advanced document formatting and structured documents.
- Notion — blocks, databases, templates, and flexible workspaces.
- Obsidian — interconnected knowledge, backlinks, and knowledge graphs.
- Microsoft OneNote — flexible notes, sections, notebooks, and multimedia content.
- Google Sheets / Excel — tables, formulas, calculations, and lightweight data processing.
- Todoist — tasks, reminders, and productivity workflows.
- A calculator — instant mathematical calculations while writing.
- Project management tools — project tracking, planning, and collaboration-ready architecture.

These are inspiration references, not instructions to copy their proprietary interfaces or assets.

The application must remain:
- Offline-first.
- Local-first.
- Responsive.
- PWA-compatible.
- Fast.
- Modular.
- Extensible.
- Suitable for personal and professional use.
- Capable of supporting users across different industries and occupations.

The main principle:

**Writing should feel effortless, calculations should feel intelligent, and managing work should happen naturally inside the same workspace.**

Do not build a collection of disconnected features. Build one coherent application with a unified document, data, and productivity architecture.

---

# 2. MOST IMPORTANT CHANGE: RICH TEXT EDITOR

## 2.1 Move Beyond Markdown-Only Editing

The current editor must evolve into a true WYSIWYG Rich Text Editor.

Users must be able to write naturally without knowing Markdown syntax.

Default experience should feel similar to Apple Notes and Google Docs.

Users should immediately be able to:
- Click and start typing.
- Select text.
- Apply formatting.
- Change paragraph styles.
- Insert elements.
- Create lists.
- Insert tables.
- Add images.
- Create calculations.
- Insert links.
- Move blocks.
- Undo and redo.
- Copy and paste formatted content.

Markdown must remain supported as an advanced mode, not the only writing mode.

Provide three editor modes:

1. **Rich Text Mode** — default, visual editing.
2. **Markdown Mode** — direct Markdown source editing.
3. **Split Mode** — source and rendered preview side by side.

All three modes must operate on the same underlying document model.

Switching between modes must not destroy formatting or content.

## 2.2 Rich Text Formatting Toolbar

Provide an intuitive contextual toolbar that appears when users select text.

Support:

### Text styles
- Normal text.
- Title.
- Subtitle.
- Heading 1.
- Heading 2.
- Heading 3.
- Heading 4.
- Heading 5.
- Heading 6.
- Quote.
- Callout.
- Code block.
- Caption.
- Small text.

### Text formatting
- Bold.
- Italic.
- Underline.
- Strikethrough.
- Inline code.
- Text color.
- Highlight color.
- Background color.
- Font size.
- Font family where appropriate.
- Clear formatting.

### Paragraph formatting
- Align left.
- Center.
- Right.
- Justify.
- Line spacing.
- Paragraph spacing.
- Indentation.
- Outdent.
- Text direction where supported.

### Lists
- Bullet list.
- Numbered list.
- Nested lists.
- Checklist.
- Task list.
- Custom list styles.

### Insert
- Image.
- Table.
- Link.
- File attachment.
- Horizontal line.
- Page break.
- Date and time.
- Emoji.
- Mathematical expression.
- Calculation block.
- Code block.
- Mermaid diagram.
- PlantUML diagram.
- Callout.
- Quote.
- Table of contents.

## 2.3 Contextual Floating Toolbar

When selecting text, display a small contextual toolbar.

Avoid taking up excessive screen space.

The toolbar should provide commonly used actions:
- Bold.
- Italic.
- Highlight.
- Link.
- Text style.
- Comment or annotation where supported.
- More formatting options.

On mobile, adapt the toolbar to touch interactions.

## 2.4 Slash Commands

Implement a slash command system.

When the user types `/`, display an insert menu.

Examples:

/title
/subtitle
/heading
/text
/todo
/checklist
/table
/image
/link
/file
/code
/quote
/callout
/calculation
/formula
/diagram
/mermaid
/plantuml
/date
/time
/divider
/page-break
/table-of-contents

The command menu must support:
- Search.
- Keyboard navigation.
- Enter to select.
- Escape to close.
- Arrow keys.
- Touch interaction.
- Recently used blocks.

Users must be able to insert blocks without leaving the keyboard.

## 2.5 Keyboard Shortcuts

Implement common shortcuts:

- Ctrl/Cmd + B: Bold.
- Ctrl/Cmd + I: Italic.
- Ctrl/Cmd + U: Underline.
- Ctrl/Cmd + K: Insert link.
- Ctrl/Cmd + Z: Undo.
- Ctrl/Cmd + Shift + Z: Redo.
- Ctrl/Cmd + Shift + 7: Numbered list where supported.
- Ctrl/Cmd + Shift + 8: Bullet list where supported.
- Ctrl/Cmd + Alt + 1: Heading 1 where supported.
- Ctrl/Cmd + Alt + 2: Heading 2 where supported.
- Ctrl/Cmd + Alt + 3: Heading 3 where supported.

Implement shortcuts without overriding browser or operating system shortcuts unnecessarily.

Provide a shortcut reference panel.

---

# 3. EDITOR EXPERIENCE & DOCUMENT DESIGN

Create a clean, professional writing environment.

## 3.1 Writing Canvas

- Centered document canvas.
- Readable content width.
- Comfortable line height.
- Clear heading hierarchy.
- Minimal visual distractions.
- Optional focus mode.
- Optional full-screen mode.
- Optional distraction-free writing.
- Responsive behavior for desktop, tablet, and mobile.

The editor should feel like a combination of Apple Notes simplicity and Google Docs document functionality.

## 3.2 Document Layout

Support:
- Standard note layout.
- A4 document layout.
- Letter document layout.
- Full-width layout.
- Narrow reading layout.
- Custom content width.

Document layout must be independent of the exported PDF page settings.

## 3.3 Block-Based Architecture

Use a structured document model.

Recommended block types:

- Paragraph.
- Heading.
- Title.
- Subtitle.
- Bullet list.
- Numbered list.
- Checklist.
- Table.
- Image.
- File.
- Code.
- Quote.
- Callout.
- Divider.
- Formula.
- Calculation.
- Diagram.
- Embed.
- Page break.
- Table of contents.

Each block should have:
- Unique ID.
- Type.
- Content.
- Attributes.
- Metadata.
- Position.
- Optional references to attachments.
- Optional creation and update timestamps.

Support:
- Drag and drop block reordering.
- Duplicate block.
- Delete block.
- Convert block type.
- Move block.
- Copy and paste blocks.
- Multi-block selection where supported.
- Undo and redo.

Use a robust editor framework such as Tiptap/ProseMirror or an equivalent architecture after auditing existing dependencies.

Do not build a fragile contentEditable implementation from scratch.

---

# 4. SIGNATURE FEATURE: SMART CALCULATION ENGINE

This is one of the most important SuperNotes features.

Users must be able to perform calculations naturally while writing notes.

The application should behave like a combination of a smart calculator, spreadsheet, and document editor.

## 4.1 Automatic Inline Calculation

Example:

roti = 10000

roti bakar = 100000

roti + roti bakar =

Expected behavior:

- Detect the calculation expression.
- Parse the variables.
- Calculate the result.
- Display a subtle calculation suggestion.
- Press Tab to insert the result.
- Press Enter only when appropriate and without disrupting normal writing.
- Escape dismisses the suggestion.
- Keep the original expression editable.

Expected visual behavior:

roti = 10.000

roti bakar = 100.000

roti + roti bakar = [100.000]

The result should appear immediately after the expression or in a suggestion popup.

Tab accepts the result.

Important:
Do not automatically replace the user's expression before confirmation.

## 4.2 Variable Recognition

Recognize variables declared in the current document.

Examples:

Harga Beli = 15000
Harga Jual = 20000
Jumlah Barang = 10

Profit = Harga Jual - Harga Beli

Total Profit = Profit * Jumlah Barang

Expected results:

Harga Beli = 15.000
Harga Jual = 20.000
Jumlah Barang = 10
Profit = 5.000
Total Profit = 50.000

Variables should support:
- Indonesian names.
- Spaces in names.
- Case-insensitive matching where appropriate.
- Numeric values.
- Decimal values.
- Negative values.
- Parentheses.
- Reassignment.
- Dependency updates.

The parser must distinguish variable names from ordinary prose.

Do not treat every sentence containing an equals sign as a calculation.

## 4.3 Calculation Trigger

Support these triggers:

1. User types `=`.
2. User completes an expression.
3. User presses Space after a recognized expression where appropriate.
4. User presses Enter after a recognized expression where appropriate.
5. User uses a dedicated calculation command.

The most important workflow:

User types:

roti + roti bakar =

SuperNotes shows:

roti + roti bakar = 110.000

User presses Tab.

The result is inserted into the document as a confirmed result.

Do not hijack Tab when:
- A normal text indentation action is expected.
- A list item should be indented.
- A table cell navigation is active.
- A code editor is active.
- The calculation suggestion is not visible.

Use contextual keyboard handling.

## 4.4 Calculation Suggestions

Display a lightweight suggestion UI.

Example:

Expression: roti + roti bakar

Result: 110.000

Actions:
- Tab / Insert result.
- Copy result.
- Insert as formula block.
- Dismiss.

The suggestion must not obstruct typing.

## 4.5 Calculation Formatting

Support:
- Indonesian locale.
- Thousands separators.
- Decimal separators.
- Configurable decimal precision.
- Currency formatting.
- Percentage formatting.
- Negative numbers.
- Rounding.
- Scientific notation where necessary.

Examples:

10000 → 10.000

1000000 → 1.000.000

12500.50 → 12.500,50

Provide configurable number formats.

Do not confuse formatting with calculation values. Store numeric values independently from their formatted representation.

## 4.6 Mathematical Operators

Support:

- Addition (+).
- Subtraction (-).
- Multiplication (* and ×).
- Division (/ and ÷).
- Modulo (% where unambiguous).
- Exponents (^).
- Parentheses.
- Decimal numbers.
- Percentage calculations.
- Comparisons where appropriate.

Provide common functions:

- SUM.
- AVERAGE.
- MIN.
- MAX.
- ROUND.
- ABS.
- COUNT.
- SQRT.
- POWER.
- IF.

Support formula references to named variables.

Example:

Modal = 500000
Biaya = 150000
Sisa = Modal - Biaya

Percentage = Sisa / Modal * 100

## 4.7 Reactive Calculation Dependencies

When a variable changes, dependent calculations should update.

Example:

Harga = 10000
Jumlah = 5
Total = Harga * Jumlah

Change Harga to 12000.

Total should automatically become 60.000.

Provide clear indication that a displayed value is calculated.

Support manual override only through an explicit action.

## 4.8 Calculation History

Provide:
- Calculation history.
- Reuse previous expressions.
- Copy result.
- Insert result into current note.
- Clear history.
- Per-note calculation context.

Do not mix calculations from unrelated documents unless the user explicitly uses a shared workspace variable.

## 4.9 Safe Calculation Engine

CRITICAL SECURITY REQUIREMENT:

Never use JavaScript eval() or new Function() to evaluate user formulas.

Use a dedicated mathematical expression parser.

Requirements:
- Tokenization.
- AST generation.
- Operator precedence.
- Variable resolution.
- Type validation.
- Division-by-zero handling.
- Invalid expression handling.
- Dependency cycle detection.
- Controlled function whitelist.
- Maximum expression complexity.
- Safe error messages.

Support exact decimal arithmetic for financial calculations using an appropriate decimal library such as decimal.js or an equivalent.

Avoid floating-point inaccuracies in money calculations.

## 4.10 Unit-Aware Calculations

Support optional units:

- kg.
- gram.
- ton.
- liter.
- ml.
- meter.
- kilometer.
- cm.
- m².
- hectare.
- hour.
- minute.
- day.
- piece.
- box.
- pack.

Example:

Panjang = 10 m
Lebar = 5 m
Luas = Panjang * Lebar

Result: 50 m²

Support compatible unit conversions.

Reject incompatible operations with a clear explanation.

---

# 5. SMART TABLES & LIGHTWEIGHT SPREADSHEET

SuperNotes must support intelligent tables.

Users should be able to create tables directly inside Notes.

Features:
- Insert rows.
- Insert columns.
- Delete rows and columns.
- Merge cells where appropriate.
- Resize columns.
- Cell alignment.
- Header rows.
- Sorting.
- Filtering for supported data tables.
- Copy and paste from Excel or Google Sheets.
- Import CSV.
- Export CSV.
- Keyboard navigation.

## 5.1 Formula-Enabled Tables

Allow formulas inside table cells.

Example:

| Item | Harga | Jumlah | Total |
|---|---:|---:|---:|
| Roti | 10.000 | 5 | =Harga*Jumlah |

Result: 50.000.

Support:
- SUM column.
- AVERAGE.
- MIN.
- MAX.
- COUNT.
- Row calculations.
- Column calculations.
- Formula references.
- Automatic recalculation.

Keep ordinary rich text tables separate from formula-enabled data tables internally, but allow conversion between them.

Do not attempt to turn every ordinary table into a spreadsheet.

---

# 6. SMART WRITING ASSISTANT

Build optional writing assistance.

Features:
- Grammar checking.
- Spelling suggestions.
- Rewrite selected text.
- Summarize document.
- Expand explanation.
- Change writing tone.
- Translate.
- Generate title.
- Generate outline.
- Extract action items.
- Create checklist from text.
- Convert paragraphs into a table.
- Generate meeting minutes.
- Generate report drafts.

AI features must be optional.

Architecture must allow:
- Local/offline functionality for non-AI features.
- Optional external AI provider integration.
- Explicit user consent before sending document content externally.
- No automatic upload of private notes.

If no AI service is connected, all core editing and productivity features must continue working.

---

# 7. UNIVERSAL PRODUCTIVITY FEATURES

SuperNotes should be useful for many kinds of work.

Do not limit the application to software developers.

Implement a modular productivity layer.

## 7.1 Tasks & To-Do

Support:
- Task title.
- Description.
- Due date.
- Priority.
- Status.
- Category.
- Tags.
- Subtasks.
- Recurrence.
- Reminders.
- Completion history.
- Links to Notes and Projects.

Views:
- List.
- Board.
- Calendar.
- Today.
- Upcoming.
- Overdue.
- Completed.

Allow users to convert a checklist item into a task.

## 7.2 Calendar & Planning

Support:
- Daily view.
- Weekly view.
- Monthly view.
- Event creation.
- Reminders.
- Task deadlines.
- Link event to Note.
- Link event to Project.
- Daily agenda.

Offline-first with local scheduling and notifications where browser permissions and platform capabilities allow.

Do not promise reliable background reminders when the browser or PWA is completely closed on platforms that do not support them.

## 7.3 Project Management

Allow users to create projects with:

- Project overview.
- Objectives.
- Notes.
- Tasks.
- Milestones.
- Deadlines.
- Documents.
- Attachments.
- Progress.
- Status.
- Budget and expense records where enabled.
- Project activity history.

Provide:
- List view.
- Kanban board.
- Timeline.
- Calendar.
- Project dashboard.

## 7.4 Knowledge Management

Implement:
- Folders and subfolders.
- Notebooks.
- Sections.
- Tags.
- Backlinks.
- Internal links.
- Related Notes.
- Graph view.
- Daily Notes.
- Templates.
- Global search.
- Full-text search.
- Recently opened Notes.
- Favorites.
- Pinned Notes.
- Archive.
- Trash.

Support internal linking with `[[Note Name]]` while maintaining rich text editing.

## 7.5 Universal Database

Allow users to create lightweight custom databases.

Examples:
- Customer database.
- Inventory.
- Supplier list.
- Contact management.
- Project tracker.
- Asset register.
- Expense records.
- Research references.
- Student records.
- Equipment maintenance.

Database field types:
- Text.
- Long text.
- Number.
- Currency.
- Percentage.
- Date.
- Time.
- Checkbox.
- Select.
- Multi-select.
- URL.
- Email.
- Phone.
- Relation.
- Formula.
- Attachment.

Views:
- Table.
- List.
- Kanban.
- Calendar.
- Gallery.

Allow a database record to open as a full document.

Support reusable database templates.

Keep the data model flexible without forcing every Note to become a database record.

---

# 8. INDUSTRY & OCCUPATION WORKSPACES

Create optional, configurable workspace templates for different sectors.

Do not create a separate application for each industry.

Use a shared core with reusable templates, custom fields, databases, and workflows.

## 8.1 Office & Administration

Templates:
- Meeting minutes.
- Correspondence.
- Memo.
- Work reports.
- Employee records.
- Attendance notes.
- Document archive.
- Task tracker.
- SOP.
- Work schedule.

## 8.2 Business & UMKM

Templates and tools:
- Sales records.
- Purchase records.
- Daily income.
- Daily expenses.
- Profit and loss summary.
- Cash flow.
- Inventory.
- Supplier records.
- Customer records.
- Product pricing.
- Purchase orders.
- Sales invoices.
- Quotations.
- Business planning.
- Daily business reports.

Include formula-ready templates.

Example:

Modal = 500000
Harga Beli = 10000
Harga Jual = 15000
Jumlah = 20
Omzet = Harga Jual * Jumlah
Total Modal = Harga Beli * Jumlah
Laba Kotor = Omzet - Total Modal

## 8.3 Software Development & IT

Templates:
- Software Requirements Specification.
- Technical Design Document.
- API Documentation.
- Database Documentation.
- ERD.
- Architecture Diagrams.
- ADR.
- Bug Reports.
- Troubleshooting Journal.
- Incident Reports.
- Deployment Checklist.
- Release Notes.
- SQL Library.
- Code Snippets.
- Server Configuration.
- API Testing Notes.

Support syntax highlighting and diagram tools.

## 8.4 Education & Research

Templates:
- Lecture Notes.
- Course Materials.
- Lesson Plans.
- Research Notes.
- Literature Review.
- Study Schedule.
- Student Progress.
- Assignments.
- Examination Preparation.
- Research Bibliography.

## 8.5 Agriculture & Farming

Templates:
- Land records.
- Crop records.
- Planting schedule.
- Harvest records.
- Fertilizer usage.
- Operational expenses.
- Irrigation schedules.
- Equipment records.
- Agricultural activity logs.
- Production calculations.

Support:
- Area calculations.
- Unit conversions.
- Cost per hectare.
- Production estimates.
- Harvest calculations.

## 8.6 Retail & Inventory

Templates:
- Product catalog.
- Stock in/out.
- Inventory valuation.
- Purchase records.
- Sales records.
- Stock opname.
- Supplier database.
- Customer database.
- Reorder tracking.
- Daily sales summary.

## 8.7 Construction & Engineering

Templates:
- Project reports.
- Material calculations.
- Work progress.
- Equipment lists.
- Measurement records.
- Quantity calculations.
- Budget estimation.
- Work schedules.
- Site inspection reports.

## 8.8 Personal & Household

Templates:
- Daily journal.
- Personal finance.
- Household expenses.
- Shopping lists.
- Goals.
- Habit tracking.
- Travel planning.
- Important documents.
- Family schedules.

## 8.9 Healthcare Administration

Provide administrative documentation templates only:
- Appointment administration.
- Inventory records.
- Equipment maintenance.
- Operational checklists.
- Non-clinical reports.

Do not present the application as a clinical decision system or replace professional medical record systems.

## 8.10 Custom Workspace Builder

Users must be able to create their own workspace without coding.

Allow:
- Custom fields.
- Custom databases.
- Custom templates.
- Custom views.
- Custom formulas.
- Custom statuses.
- Custom workflows.
- Custom dashboards.

The goal is to make SuperNotes adaptable to industries that are not explicitly listed.

---

# 9. SMART DOCUMENT FEATURES

## 9.1 Document Outline

Automatically generate an outline from headings.

Allow navigation to any heading.

## 9.2 Table of Contents

Insert automatic table of contents.

Update when headings change.

## 9.3 Document Statistics

Display:
- Word count.
- Character count.
- Paragraph count.
- Reading time estimate.
- Page estimate.
- Number of headings.
- Number of images.
- Number of tables.
- Last edited time.

## 9.4 Version History

Support:
- Automatic snapshots.
- Manual checkpoints.
- Compare versions.
- Restore previous version.
- Version labels.
- Change summaries where possible.

## 9.5 Comments & Annotations

Support optional comments attached to text ranges or document blocks.

Preserve comments in the internal document model.

Allow comments to be included or excluded during export.

---

# 10. QUICK CAPTURE & UNIVERSAL INPUT

Users must be able to capture information quickly.

Provide:

- Quick Note.
- Quick Task.
- Quick Calculation.
- Quick Voice Note where browser support allows.
- Quick Image Capture.
- Clipboard Paste.
- Screenshot Attachment.
- File Import.
- Web Link Capture.
- Daily Journal.

Support a global quick capture interface.

Users should be able to save information first and organize it later.

---

# 11. SMART SEARCH

Build powerful search across the entire workspace.

Search:
- Note titles.
- Note content.
- Headings.
- Tags.
- Projects.
- Tasks.
- Database records.
- Attachments metadata.
- Code snippets.
- Calculations.
- Document content where indexed.

Support:
- Full-text search.
- Filters.
- Search operators.
- Recent searches.
- Search suggestions.
- Highlighted results.
- Search within current Note.
- Search within current Project.

Search must work offline for locally stored content.

---

# 12. IMPORT, EXPORT & DOCUMENT COMPATIBILITY

Preserve and improve existing import/export features.

Import:
- Markdown.
- TXT.
- PDF.
- DOCX.
- HTML.
- CSV.
- JSON.
- Images.
- Code files.
- Mermaid.
- PlantUML.
- ZIP packages.

Export:
- PDF.
- DOCX.
- Markdown.
- HTML.
- TXT.
- CSV.
- JSON.
- ZIP backup.

PDF must preserve professional document layout.

DOCX must be truly editable.

CSV must support database and table exports.

ZIP must preserve Notes, attachments, metadata, relationships, and workspace structure.

Provide export templates and preview.

---

# 13. OFFLINE-FIRST & DATA ARCHITECTURE

Keep local-first architecture.

Primary storage:
- IndexedDB.
- Dexie.js.
- Blob storage for attachments.

Use structured storage for:
- Notes.
- Document blocks.
- Tasks.
- Projects.
- Databases.
- Formulas.
- Calculation contexts.
- Attachments.
- Templates.
- Settings.
- Version history.

Requirements:
- Autosave.
- Transactional writes.
- Data migration.
- Recovery from unexpected shutdown.
- Storage usage monitoring.
- Export and restore.
- Duplicate detection.
- Local full-text indexing.

Cloud backup and synchronization must remain optional.

Google Drive backup may be integrated as an optional backup provider.

Firebase or another synchronization provider may be added later.

Never make cloud connectivity mandatory for core functionality.

---

# 14. RECOMMENDED TECHNOLOGY DIRECTION

Audit the existing codebase before changing dependencies.

Potential technologies:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- Lucide Icons.
- Zustand.
- Tiptap / ProseMirror for rich text editing.
- Dexie.js / IndexedDB.
- Decimal.js for precise decimal calculations.
- A safe expression parser for formula evaluation.
- Mermaid.js.
- PlantUML integration.
- CodeMirror 6 for source and code editing.
- PDF.js for PDF viewing and extraction.
- Suitable DOCX generation library.
- PWA support through Vite PWA / Workbox.

Do not add unnecessary libraries.

Do not replace working infrastructure without a clear technical reason.

---

# 15. UX & PRODUCT DESIGN PRINCIPLES

SuperNotes must feel professional, fast, and intuitive.

Design principles:

1. Minimal visual clutter.
2. Consistent spacing.
3. Clear hierarchy.
4. Natural writing experience.
5. Contextual tools.
6. Keyboard-first desktop experience.
7. Touch-friendly mobile experience.
8. Accessible controls.
9. Fast search and navigation.
10. Consistent design language.

Provide:
- Light mode.
- Dark mode.
- System theme.
- Customizable accent color.
- Responsive sidebar.
- Command palette.
- Quick actions.
- Keyboard shortcuts.
- Focus mode.
- Full-screen editor.

Avoid turning the editor into a complicated toolbar full of buttons.

Use contextual menus, slash commands, keyboard shortcuts, and progressive disclosure.

---

# 16. IMPLEMENTATION STRATEGY

IMPORTANT: This is a large product evolution.

Do not implement everything in one unstructured coding operation.

First inspect the existing SuperNotes codebase.

Produce an architecture audit containing:

1. Current editor architecture.
2. Current note data model.
3. Existing Markdown parser.
4. Existing storage model.
5. Existing import/export architecture.
6. Existing attachment system.
7. Existing calculation capabilities.
8. Current dependencies.
9. Features that can be reused.
10. Architectural limitations.
11. Migration risks.
12. Recommended implementation plan.

Then implement in phases.

### PHASE 1 — RICH TEXT FOUNDATION
- Introduce structured rich text document model.
- Implement WYSIWYG editor.
- Add title, subtitle, heading, and paragraph styles.
- Add formatting toolbar.
- Add slash commands.
- Add keyboard shortcuts.
- Add undo and redo.
- Preserve Markdown compatibility.
- Ensure autosave and offline persistence.

### PHASE 2 — SMART CALCULATION ENGINE
- Build safe formula parser.
- Add variable recognition.
- Add inline calculation suggestions.
- Implement Tab to accept calculation result.
- Add decimal precision.
- Add Indonesian number formatting.
- Add reactive variable dependencies.
- Add calculation history.
- Add unit-aware calculations.

### PHASE 3 — ADVANCED DOCUMENT BLOCKS
- Tables.
- Formula tables.
- Images.
- Attachments.
- Code blocks.
- Callouts.
- Diagrams.
- Mathematical expressions.
- Table of contents.

### PHASE 4 — PRODUCTIVITY WORKSPACE
- Tasks.
- Calendar.
- Projects.
- Databases.
- Templates.
- Dashboards.
- Quick capture.

### PHASE 5 — INDUSTRY WORKSPACES
- Business and UMKM.
- IT and software development.
- Education.
- Agriculture.
- Retail.
- Construction.
- Administration.
- Personal productivity.
- Custom workspace builder.

### PHASE 6 — KNOWLEDGE MANAGEMENT
- Backlinks.
- Graph view.
- Related Notes.
- Daily Notes.
- Advanced search.
- Version history.
- Comments.

### PHASE 7 — DOCUMENT ENGINE
- PDF.
- DOCX.
- HTML.
- Markdown.
- CSV.
- JSON.
- ZIP.
- Export preview.
- Professional templates.

### PHASE 8 — HARDENING
- Performance.
- Accessibility.
- Security.
- Storage reliability.
- Offline behavior.
- Migration.
- Automated tests.
- Browser compatibility.
- Mobile compatibility.

---

# 17. ACCEPTANCE CRITERIA

The transformation is successful when:

### Editor
- Users can write naturally without Markdown.
- Title, subtitle, and heading styles work.
- Rich formatting works.
- Lists and tables work.
- Images and attachments work.
- Markdown mode remains available.
- Switching modes preserves content.
- Autosave works.
- Undo and redo work.

### Calculation
- Variables can be declared inside Notes.
- Mathematical expressions are recognized.
- Results appear while typing.
- Tab inserts the suggested result.
- Financial calculations use precise decimal arithmetic.
- Dependent calculations update correctly.
- Invalid formulas show understandable errors.
- No unsafe JavaScript evaluation is used.

### Productivity
- Tasks can be linked to Notes.
- Projects can contain Notes and tasks.
- Databases can be customized.
- Templates accelerate common workflows.
- Users can configure workspaces for different occupations.

### Compatibility
- Existing Notes remain accessible.
- Existing Markdown documents remain supported.
- Existing attachments remain intact.
- Existing backups can be restored.
- Existing PDF and DOCX export functionality is not broken.

### Quality
- No fake buttons.
- No placeholder functionality presented as complete.
- No silent data loss.
- No unnecessary network dependency.
- No accidental deletion of user content.
- No major performance regressions.

---

# 18. FINAL EXECUTION COMMAND

Start by auditing the existing SuperNotes repository.

Do not immediately rewrite the entire application.

Your first priority is to implement a robust Rich Text Editor that feels as natural as Apple Notes and provides the document capabilities of Google Docs.

Your second priority is the Smart Calculation Engine, particularly the ability to define variables and calculate expressions naturally while writing.

Your third priority is to evolve SuperNotes into a universal workspace through modular productivity features, databases, templates, and industry-specific workflows.

For each phase:

1. Explain the implementation plan.
2. Identify files and modules to change.
3. Implement the feature.
4. Run tests.
5. Fix regressions.
6. Verify the actual UI.
7. Verify persistence and offline behavior.
8. Update documentation.
9. Report completed functionality and remaining limitations.

Maintain backward compatibility with existing SuperNotes data.

Do not claim a feature is complete until it has been implemented and tested.

**FINAL PRODUCT VISION:**

SuperNotes should become one application where people can write documents, take notes, calculate financial values, manage tasks, organize projects, maintain databases, create technical documentation, track business operations, and manage their knowledge.

It must be powerful enough for professional work while remaining as easy to use as a simple notes application.