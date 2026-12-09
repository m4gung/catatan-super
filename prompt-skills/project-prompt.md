# MASTER PROMPT — SUPERNOTES
## Offline-First Personal Notes & Developer Knowledge Management System

### 1. ROLE

You are a Senior Full-Stack Software Engineer, Software Architect, UI/UX Designer, PWA Specialist, and Developer Productivity Engineer.

Your task is to design and build a production-ready application named **SuperNotes**.

SuperNotes is a modern personal note-taking application inspired by Apple Notes, Notion, Obsidian, and developer documentation tools.

This is not merely a simple CRUD notes application.

The application must combine:
- Personal note-taking.
- Markdown editor and viewer.
- Technical documentation management.
- PlantUML and Mermaid diagram editor.
- Code snippet management.
- Document reader and exporter.
- Personal knowledge management.
- Offline-first productivity workspace.

You must implement real working functionality. Do not create buttons that only look functional, fake data presented as real functionality, or placeholder pages without implementation.

### 2. PRODUCT OBJECTIVE

Build an application that allows users to:
1. Create and manage personal notes.
2. Write and open Markdown files.
3. Read and edit technical documentation.
4. Write and render PlantUML diagrams.
5. Write and render Mermaid diagrams.
6. Store programming code snippets.
7. Organize technical knowledge by project.
8. Export notes into Markdown, PDF, and Word DOCX.
9. Work offline using PWA capabilities.
10. Backup and restore all personal data.

The application must be comfortable for both everyday note-taking and professional software development work.

### 3. TECHNOLOGY STACK

Use the following preferred stack:

Frontend:
- React.js.
- TypeScript.
- Vite.
- Tailwind CSS.
- shadcn/ui.
- Lucide Icons.
- Zustand for state management.
- TanStack Query when appropriate.

Editor:
- CodeMirror 6 or another suitable Markdown editor.
- Markdown-it or unified/remark ecosystem.
- Syntax highlighting using Shiki or an equivalent.
- Support editor and live preview modes.

Diagram:
- PlantUML integration.
- Mermaid.js.
- SVG rendering.
- Diagram export to PNG and SVG.

Document:
- PDF generation using a reliable browser-compatible PDF solution.
- DOCX generation using a suitable document generation library.
- Markdown parser and renderer.
- Print stylesheet.

Storage:
- IndexedDB using Dexie.js.
- Local-first architecture.
- File System Access API where supported.
- Browser download fallback.

PWA:
- Web App Manifest.
- Service Worker.
- Workbox or equivalent.
- Offline application shell.
- Installable on desktop and mobile.

Architecture:
- Modular architecture.
- Reusable components.
- Feature-based folder structure.
- Strict TypeScript.
- Error handling.
- Data validation.
- Unit and integration testing.

Use stable and maintained dependencies. Verify browser compatibility before selecting libraries.

### 4. UI/UX DESIGN

Create a premium, minimalist, modern interface.

Design references:
- Apple Notes simplicity.
- Notion workspace organization.
- Obsidian knowledge management.
- VS Code developer productivity.

Design characteristics:
- Clean interface.
- Minimal visual clutter.
- Excellent typography.
- Rounded corners.
- Subtle shadows.
- Responsive layouts.
- Light and dark themes.
- Smooth interactions.
- Keyboard-first navigation.

Desktop layout:

LEFT SIDEBAR:
- Application logo.
- Quick Notes.
- All Notes.
- Favorites.
- Pinned Notes.
- Recent Notes.
- Daily Notes.
- Folders.
- Tags.
- Developer Workspace.
- Diagram Studio.
- Code Snippets.
- Trash.
- Settings.

MIDDLE PANEL:
- Search input.
- Filter and sorting.
- Notes list.
- Note title.
- Short content preview.
- Updated timestamp.
- Tags and favorite indicators.

MAIN EDITOR:
- Note title.
- Formatting toolbar.
- Markdown editor.
- Live preview.
- Save status.
- Word count.
- Character count.
- Export menu.
- More actions.

Mobile layout:
- Bottom navigation or adaptive sidebar.
- Full-screen note editor.
- Touch-friendly controls.
- Responsive toolbar.
- Mobile-friendly preview.
- Support tablet and phone screen sizes.

### 5. CORE MODULES

#### MODULE A — SMART NOTES

Implement:

- Create note.
- Edit note.
- Delete note.
- Restore deleted note.
- Permanently delete note.
- Pin note.
- Favorite note.
- Archive note.
- Duplicate note.
- Move note between folders.
- Assign multiple tags.
- Search note titles and contents.
- Sort by title, created date, and modified date.
- Autosave.
- Undo and redo.
- Note version history.
- Word and character count.

Support note types:
- Plain text.
- Rich text.
- Markdown.
- Checklist.
- Code note.
- Technical documentation.

Each note must have:
- Unique ID.
- Title.
- Content.
- Format.
- Folder ID.
- Tags.
- Created timestamp.
- Updated timestamp.
- Favorite status.
- Pinned status.
- Archived status.
- Version information.

#### MODULE B — MARKDOWN STUDIO

This is one of the application's most important modules.

Support:
- Open `.md` files.
- Import Markdown files.
- Edit Markdown.
- Preview Markdown.
- Export Markdown.
- Split view.
- Full-screen editor.
- Syntax highlighting.
- Markdown toolbar.
- Keyboard shortcuts.

Markdown syntax support:

- Headings.
- Bold and italic.
- Strikethrough.
- Lists.
- Numbered lists.
- Checklists.
- Blockquotes.
- Tables.
- Links.
- Images.
- Code blocks.
- Inline code.
- Horizontal rules.
- Footnotes.
- Mathematical formulas using KaTeX.

Support internal links:
`[[Note Name]]`

Support code blocks with language identification:

```java
public class Example {
    public static void main(String[] args) {
        System.out.println("Hello SuperNotes");
    }
}
```

When opening a Markdown file, preserve the original Markdown syntax as much as possible.

Do not silently convert Markdown content into an incompatible format.

#### MODULE C — PLANTUML STUDIO

Build a dedicated PlantUML editor.

Requirements:

1. PlantUML source editor.
2. Live diagram preview.
3. Syntax highlighting.
4. Error handling.
5. Diagram zoom.
6. Full-screen preview.
7. Copy source.
8. Save diagram.
9. Export PNG.
10. Export SVG.
11. Export source as `.puml` or `.plantuml`.
12. Embed diagrams inside Markdown notes.

Support:
- Sequence Diagram.
- Class Diagram.
- Use Case Diagram.
- Activity Diagram.
- Component Diagram.
- Deployment Diagram.
- State Diagram.
- Object Diagram.
- ER Diagram.

Example:

```plantuml
@startuml
actor User
participant "Spring Boot API" as API
database PostgreSQL

User -> API: Login Request
API -> PostgreSQL: Validate User
PostgreSQL --> API: User Data
API --> User: Authentication Result
@enduml
```

Important:
- Support a local rendering engine when practical.
- External PlantUML server can be an optional fallback.
- Never transmit private diagram source to an external server without explicit user consent.
- Clearly display rendering errors.
- Preserve source code independently of rendered output.

#### MODULE D — MERMAID STUDIO

Support Mermaid syntax and live preview.

Diagram types:
- Flowchart.
- Sequence Diagram.
- Class Diagram.
- State Diagram.
- Entity Relationship Diagram.
- Gantt Chart.
- User Journey.
- Git Graph.
- Mindmap.

Allow Mermaid diagrams to be embedded inside Markdown notes.

Example:

```mermaid
flowchart TD
    A[User] --> B[Frontend]
    B --> C[Spring Boot API]
    C --> D[(PostgreSQL)]
```

Provide export options:
- SVG.
- PNG where supported.
- Markdown source.

#### MODULE E — DEVELOPER WORKSPACE

Create a specialized workspace for programmers.

Features:

1. Project Management
   - Create project.
   - Edit project.
   - Archive project.
   - Project description.
   - Project-specific folders.
   - Project-specific notes.

2. Code Snippet Manager
   - Save code snippets.
   - Language selection.
   - Syntax highlighting.
   - Copy code.
   - Search snippets.
   - Tags.
   - Favorite snippets.
   - Snippet descriptions.

3. API Documentation
   - Endpoint documentation.
   - HTTP method.
   - Request headers.
   - Request body.
   - Response body.
   - Example requests.
   - Authentication notes.

4. Database Notes
   - SQL queries.
   - Table documentation.
   - Database schema.
   - ERD diagrams.
   - Stored procedures.

5. Configuration Library
   - application.yml.
   - application.properties.
   - Dockerfile.
   - docker-compose.yml.
   - Nginx configuration.
   - Environment variable documentation.

6. Troubleshooting Journal
   - Problem description.
   - Error message.
   - Root cause.
   - Solution.
   - Code fix.
   - Related project.
   - Date.
   - Tags.

7. Technical Reference
   - Programming references.
   - Framework documentation.
   - Useful commands.
   - Development notes.
   - Architecture decisions.

IMPORTANT SECURITY:
- Never execute arbitrary code snippets.
- Treat all saved source code and configuration files as untrusted content.
- Warn users before exposing secrets or credentials during export.
- Provide optional redaction of tokens, passwords, and API keys.

#### MODULE F — DOCUMENT STUDIO

Allow users to import, view, and export documents.

Required formats:

Import:
- `.md`
- `.markdown`
- `.txt`
- `.puml`
- `.plantuml`
- `.mmd`

Export:
- `.md`
- `.pdf`
- `.docx`
- `.txt`
- `.png`
- `.svg`

PDF requirements:
- A4 and other standard paper sizes.
- Portrait and landscape.
- Margins.
- Page numbering.
- Header and footer.
- Document title.
- Table of contents.
- Images.
- Tables.
- Code blocks.
- PlantUML diagrams.
- Mermaid diagrams.

DOCX requirements:
- Proper heading hierarchy.
- Paragraph formatting.
- Tables.
- Lists.
- Code blocks.
- Images.
- Diagrams.
- Page breaks.
- Header and footer.

Provide export preview before generating files.

For diagram exports, ensure that diagrams are rendered before embedding them into PDF or DOCX.

Preserve content formatting as closely as possible.

#### MODULE G — KNOWLEDGE MANAGEMENT

Implement:

- Folder hierarchy.
- Tags.
- Backlinks.
- Internal links.
- Related notes.
- Daily Notes.
- Knowledge Graph.
- Recent notes.
- Favorites.
- Global search.

Graph View:
- Display notes as nodes.
- Display relationships as edges.
- Click nodes to open notes.
- Zoom and pan.
- Filter by folder or tag.

#### MODULE H — SEARCH ENGINE

Create fast global search.

Search:
- Note titles.
- Note contents.
- Markdown text.
- Code snippets.
- Project names.
- Tags.
- API documentation.
- Troubleshooting entries.

Support:
- Full-text search.
- Search filters.
- Recent searches.
- Highlight matching keywords.

#### MODULE I — TEMPLATE CENTER

Provide ready-to-use templates.

Personal:
- Daily Journal.
- Meeting Notes.
- To-do List.
- Project Planning.
- Personal Documentation.

Developer:
- Software Requirements Specification.
- Technical Design Document.
- API Documentation.
- Database Documentation.
- Architecture Decision Record (ADR).
- Bug Report.
- Troubleshooting Report.
- Code Review.
- Deployment Checklist.
- Release Notes.
- Incident Report.

PlantUML:
- Sequence Diagram.
- Class Diagram.
- Use Case Diagram.
- Activity Diagram.
- Component Diagram.

#### MODULE J — BACKUP AND DATA MANAGEMENT

Implement:

- Export all notes.
- Import backup.
- Restore backup.
- Automatic local backup where supported.
- JSON backup.
- Markdown folder export.
- Attachment backup.
- Backup validation.
- Duplicate detection.
- Storage usage indicator.

Provide a complete backup format that preserves:
- Notes.
- Folders.
- Tags.
- Attachments.
- Projects.
- Snippets.
- Diagrams.
- Relationships.
- Metadata.

### 6. DATA ARCHITECTURE

Use IndexedDB as the primary local database.

Recommended entities:

- Note
- Folder
- Tag
- Attachment
- Project
- CodeSnippet
- Diagram
- NoteVersion
- Template
- NoteLink
- AppSettings

Define proper relationships and indexes.

Use UUIDs for identifiers.

All data operations must be asynchronous.

Implement a repository/service layer to separate business logic from UI components.

Design the data layer so future cloud synchronization can be added without rewriting the application.

### 7. OFFLINE-FIRST PWA

The application must:

- Install as a PWA.
- Work without an internet connection after installation.
- Save changes locally.
- Load notes offline.
- Render supported diagrams offline.
- Support offline Markdown editing.
- Cache application assets.
- Provide update notifications.
- Prevent accidental data loss.

Important:
Do not claim that every browser API is available offline or on every device.

For unsupported browser features, provide graceful fallbacks.

### 8. SETTINGS

Implement:

- Light mode.
- Dark mode.
- System theme.
- Font size.
- Editor font family.
- Editor width.
- Default editor mode.
- Autosave configuration.
- Keyboard shortcut settings.
- Default export format.
- Backup settings.
- Storage information.
- Privacy settings.

### 9. KEYBOARD SHORTCUTS

Provide:

- Ctrl/Cmd + N: New Note.
- Ctrl/Cmd + S: Save.
- Ctrl/Cmd + F: Search.
- Ctrl/Cmd + P: Command Palette.
- Ctrl/Cmd + Shift + P: Advanced Commands.
- Ctrl/Cmd + B: Bold.
- Ctrl/Cmd + I: Italic.
- Ctrl/Cmd + K: Insert Link.
- Ctrl/Cmd + Shift + D: New Diagram.

Shortcuts must not interfere with browser defaults unnecessarily.

### 10. PERFORMANCE REQUIREMENTS

Prioritize:

- Fast initial loading.
- Lazy loading.
- Efficient rendering.
- Debounced autosave.
- IndexedDB indexing.
- Virtualized large lists when necessary.
- Efficient Markdown rendering.
- Diagram rendering on demand.
- Memory-efficient attachment handling.

Do not rerender the entire application whenever a single note changes.

Avoid unnecessary dependencies.

### 11. SECURITY AND DATA PRIVACY

- Local-first by default.
- No mandatory account.
- No mandatory cloud storage.
- No external analytics by default.
- No automatic transmission of private notes.
- Validate imported files.
- Sanitize rendered HTML.
- Prevent XSS.
- Protect against malicious Markdown content.
- Avoid exposing API keys.
- Provide clear privacy disclosures for external rendering services.

### 12. TESTING

Implement tests for:

- Creating notes.
- Updating notes.
- Deleting and restoring notes.
- Folder management.
- Tag management.
- Markdown import.
- Markdown export.
- PDF export.
- DOCX export.
- PlantUML rendering.
- Mermaid rendering.
- Backup and restore.
- Offline functionality.
- Search functionality.
- Responsive UI.

Include integration and end-to-end testing for critical workflows.

### 13. DEVELOPMENT RULES

Follow these rules strictly:

1. Build real functionality, not static mockups.
2. Do not invent completed functionality.
3. Do not leave nonfunctional buttons.
4. Use reusable components.
5. Keep code modular.
6. Follow clean coding principles.
7. Avoid unnecessary abstraction.
8. Handle errors properly.
9. Use TypeScript types correctly.
10. Keep the application maintainable and extensible.
11. Preserve existing working functionality when adding features.
12. Verify library APIs and compatibility.
13. Do not implement features by creating unnecessary technical debt.
14. Test every major feature before declaring it complete.

### 14. REQUIRED PROJECT STRUCTURE

Use a feature-oriented structure similar to:

src/
├── app/
│   ├── router/
│   ├── providers/
│   └── layouts/
├── components/
│   ├── ui/
│   ├── editor/
│   ├── markdown/
│   ├── diagrams/
│   └── common/
├── features/
│   ├── notes/
│   ├── folders/
│   ├── tags/
│   ├── markdown-studio/
│   ├── plantuml-studio/
│   ├── mermaid-studio/
│   ├── developer-workspace/
│   ├── snippets/
│   ├── documents/
│   ├── knowledge-graph/
│   ├── search/
│   ├── templates/
│   ├── backup/
│   └── settings/
├── database/
│   ├── db.ts
│   ├── schema.ts
│   ├── repositories/
│   └── migrations/
├── services/
├── hooks/
├── stores/
├── utils/
├── types/
└── styles/

public/
├── icons/
├── manifest.json
└── offline.html

### 15. IMPLEMENTATION ROADMAP

Build incrementally.

PHASE 1 — FOUNDATION
- Project setup.
- UI architecture.
- Responsive dashboard.
- Theme system.
- PWA configuration.
- IndexedDB setup.

PHASE 2 — CORE NOTES
- CRUD notes.
- Folder management.
- Tags.
- Search.
- Autosave.
- Favorites.
- Pin notes.

PHASE 3 — MARKDOWN STUDIO
- Markdown editor.
- Live preview.
- Markdown import.
- Markdown export.
- Internal links.
- Code highlighting.

PHASE 4 — DIAGRAM STUDIO
- PlantUML editor.
- PlantUML renderer.
- Mermaid editor.
- Mermaid renderer.
- Diagram export.
- Embed diagrams into notes.

PHASE 5 — DEVELOPER WORKSPACE
- Project management.
- Code snippets.
- API documentation.
- Database documentation.
- Troubleshooting journal.
- Configuration library.

PHASE 6 — DOCUMENT STUDIO
- PDF export.
- DOCX export.
- Print preview.
- Document formatting.
- Diagram embedding.

PHASE 7 — KNOWLEDGE MANAGEMENT
- Backlinks.
- Daily Notes.
- Graph View.
- Templates.
- Related notes.

PHASE 8 — BACKUP AND HARDENING
- Backup and restore.
- Performance optimization.
- Security audit.
- Browser compatibility.
- PWA testing.
- End-to-end testing.

### 16. ACCEPTANCE CRITERIA

The application is not considered complete unless:

- Users can create and edit notes.
- Notes persist after browser refresh.
- Notes remain accessible offline.
- Users can organize notes into folders.
- Users can search notes.
- Markdown files can be imported and edited.
- Markdown preview works correctly.
- Markdown export produces valid files.
- PlantUML source can be edited and rendered.
- Mermaid diagrams can be edited and rendered.
- Diagrams can be exported.
- PDF export works.
- DOCX export works.
- Code snippets can be saved and copied.
- Backup and restore work.
- Mobile and desktop layouts work.
- No critical errors appear in the browser console.
- Critical workflows pass automated tests.

### 17. FIRST EXECUTION INSTRUCTION

Do not attempt to implement every module in a single step.

Start by:

1. Analyzing the complete requirements.
2. Defining the final architecture.
3. Validating technology choices and browser compatibility.
4. Creating the project structure.
5. Preparing the database schema.
6. Creating the responsive application shell.
7. Implementing the PWA foundation.
8. Implementing Phase 1.

After Phase 1:
- Run the application.
- Test desktop and mobile layouts.
- Test offline behavior.
- Verify IndexedDB.
- Report completed functionality.
- Report known limitations.
- Provide the next implementation commands.

Continue phase by phase while preserving all previously implemented functionality.

**FINAL PRODUCT GOAL:**

Deliver a polished, reliable, offline-first SuperNotes application that combines the simplicity of Apple Notes with the flexibility of Markdown, the technical power of PlantUML, and the productivity of a professional developer knowledge management system.



Bertindaklah sebagai Senior Frontend Architect dan UI/UX Designer. Buatkan aplikasi web Progressive Web App (PWA) "Super Notes" yang menggabungkan estetika minimalis dan kemudahan Apple Notes (iOS/macOS) dengan kekuatan editor teknis untuk programmer.

### 1. Arsitektur & Tech Stack
- **PWA & Offline-First:** Wajib memiliki `manifest.json` dan Service Worker agar bisa di-install di desktop/mobile dan berjalan 100% offline.
- **Penyimpanan Lokal:** Gunakan IndexedDB (via Dexie.js atau wrapper native) untuk menyimpan semua catatan, folder, lampiran gambar (Base64/Blob), dan cache diagram.
- **UI Framework:** Gunakan Tailwind CSS dengan dukungan Dark Mode & Light Mode (mengikuti sistem + toggle manual).
- **Kompatibilitas:** Responsif penuh (3-pane layout di desktop: Sidebar Folder, Daftar Catatan, Area Editor; navigasi slide/drawer yang mulus di mobile).

### 2. Fitur Utama (Ala iOS Notes)
- **Manajemen Folder & Pinning:** Buat/edit/hapus folder, folder khusus "All Notes", "Pinned", dan "Recently Deleted" (Trash dengan auto-restore/hapus permanen).
- **Rich Formatting & Checklist:** Mendukung heading, bold, italic, tabel, kutipan, dan *interactive checklist* (checkbox yang bisa dicentang dan otomatis mengurutkan item selesai ke bawah jika diaktifkan).
- **Pencarian Instan:** Search bar real-time yang mencari judul, isi catatan, dan `#tag`.
- **Auto-Save:** Setiap ketikan tersimpan otomatis ke IndexedDB dengan indikator status penyimpanan.

### 3. Fitur Khusus Programmer
- **Dual Editor Mode:** Toggle cepat antara mode *Rich/Preview* (ala Apple Notes) dan *Split-Screen Markdown* (Editor di kiri, Live Preview di kanan).
- **PlantUML & Mermaid.js Support:**
  - Blok kode ```plantuml otomatis di-encode (deflate + PlantUML base64) dan dirender menjadi diagram SVG/PNG dengan mekanisme caching lokal.
  - Blok kode ```mermaid dirender langsung secara offline menggunakan library Mermaid.js.
  - Sertakan tombol zoom/download SVG pada setiap diagram yang dirender.
- **Code Blocks Pro:** Syntax highlighting (menggunakan Highlight.js atau Prism.js) dengan label bahasa, nomor baris, tombol *Copy Code* 1-klik, dan tombol *Format JSON* khusus untuk blok kode JSON.
- **Command Palette (`Cmd+K` / `Ctrl+K`):** Modal pencarian cepat untuk pindah catatan, buat catatan baru, atau ganti tema via keyboard.
- **Wiki-Links:** Mendukung tautan antar catatan menggunakan sintaks `[[Judul Catatan]]`.

### 4. Fitur File Import & Export
- **Import / Buka File `.md`:**
  - Mendukung drag-and-drop file `.md` ke dalam aplikasi atau via tombol *Open File*.
  - Otomatis mengubah nama file menjadi judul catatan dan mem-parsing kontennya.
- **Export Multi-Format:**
  - **Export ke `.md`:** Mengunduh file Markdown murni beserta metadata dasar.
  - **Export ke `.pdf`:** Merender tampilan preview (termasuk tabel, code block, dan diagram PlantUML/Mermaid) menjadi file PDF yang rapi (gunakan `html2pdf.js` atau print stylesheet khusus).
  - **Export ke `.docx`:** Mengonversi konten catatan menjadi file Microsoft Word `.docx` yang rapi (gunakan library client-side seperti `docx` atau `html-docx-js`).
- **Backup & Restore:** Fitur export/import seluruh database catatan ke dalam 1 file `.json` untuk keamanan data.

### 5. Standar Desain UI/UX
- Gaya visual bersih ala Apple Notes: tipografi tajam (Inter / system-ui), aksen warna kuning/amber khas iOS Notes untuk ikon aktif dan highlight, border halus, dan padding yang lega.
- Sertakan catatan contoh (*welcome note*) saat pertama kali dibuka yang mendemonstrasikan checklist, code block, tabel, dan contoh diagram PlantUML agar semua fitur langsung terlihat bekerja.

### 6. Instruksi Pengerjaan
1. Buat struktur proyek yang modular dan bersih.
2. Jelaskan langkah instalasi dan cara menjalankan aplikasinya secara lokal.
3. Pastikan tidak ada fitur yang hanya berupa placeholder—semua fungsi import/export, PlantUML rendering, dan penyimpanan IndexedDB harus berfungsi penuh.