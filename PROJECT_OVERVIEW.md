# SuperNotes — Project Overview

**SuperNotes** is an offline-first Personal Notes & Developer Knowledge Management Progressive Web App (PWA) combining Apple Notes minimalism with developer-grade Markdown, PlantUML, Mermaid, Code Snippets, Image Management, Universal Document Import, Multi-Format Export (`.md`, `.pdf`, `.docx`, `.txt`), Knowledge Graph, and Portable Encrypted Cloud Backup.

## 1. Architecture & Tech Stack
- **Frontend**: React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4, Lucide Icons, Zustand.
- **Editor & Markdown**: CodeMirror 6, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-sanitize`, `highlight.js`.
- **Diagrams**: Mermaid.js (100% offline SVG), PlantUML (`plantuml-encoder` + IndexedDB SVG cache + opt-in external/local server).
- **Storage**: IndexedDB via Dexie.js (`SuperNotesDB`) with repository pattern (`src/database/repositories/`) for 11 entities (`Note`, `Folder`, `Tag`, `Attachment`, `Project`, `CodeSnippet`, `Diagram`, `NoteVersion`, `Template`, `NoteLink`, `AppSettings`).
- **Documents & Backup**: `docx`, `jszip`, `pdfjs-dist`, `mammoth`, `turndown`, Web Crypto API (`AES-256-GCM`), optional Google Drive & Firebase adapters.
- **PWA**: `vite-plugin-pwa` + Workbox service worker, `manifest.json`, `offline.html`, relative `./` base path for GitHub Pages subpath hosting.

## 2. Core Modules
1. **Smart Notes**: CRUD, pin, favorite, archive, soft-delete/restore (Trash), duplicate, folders, `#tags`, autosave, version history, word/char count.
2. **Markdown Studio**: CodeMirror 6 + Live Preview + Split View + Full-Screen, interactive checklists (with optional auto-sort), Code Blocks Pro (language badge, line numbers, 1-click Copy, Format JSON), KaTeX, `[[Wiki-Links]]`.
3. **Image Insertion & Management**: Local upload, clipboard paste, drag-drop, URL insert, IndexedDB Blob storage (no Base64 bloat), quality presets, resize/align/caption toolbar, Image Gallery, and full PDF/DOCX/ZIP export integration.
4. **PlantUML & Mermaid Studio**: Dedicated editor + inline Markdown rendering, zoom, fullscreen, SVG/PNG/`.puml`/`.mmd` export, offline SVG cache.
5. **Developer Workspace & Snippets**: Project management, API docs, DB/ERD notes, Config Library, Troubleshooting Journal, Code Snippet Manager, and regex-based secret scanner & redactor.
6. **Universal Import Center**: Batch import for `.md`, `.txt`, `.html`, `.rtf`, `.pdf` (Mozilla PDF.js + optional lazy OCR via Tesseract.js), `.docx` (Mammoth.js), `.puml`, `.mmd`, source code, images, and `.zip` archives with magic-byte validation.
7. **Document Studio**: Print Preview modal with paper size/orientation, TOC, secret redaction, Print/PDF, Word `.docx`, `.md`, and `.txt`.
8. **Knowledge Management**: Automatic `[[Wiki-Link]]` sync, Backlinks, Related Notes, Daily Notes (`YYYY-MM-DD`), interactive Knowledge Graph, and Template Center.
9. **Backup, Cloud & Security**: Portable ZIP & JSON backups, optional AES-256-GCM encryption, optional Google OAuth + Drive backup, optional Firebase Firestore sync, HTML/SVG sanitization.

## 3. Project Structure
```text
src/
├── app/            # AppShell, Sidebar, NotesListPanel, NoteEditorPanel
├── components/     # editor, markdown, diagrams, common (CommandPalette, PwaUpdatePrompt)
├── features/       # attachments, developer-workspace, diagrams, documents,
│                   # import-center, knowledge-graph, notes, settings, snippets, templates
├── database/       # db.ts, seed.ts, repositories/
├── services/       # markdown, plantuml, mermaid, documentExport, backup, image, importCenter, knowledge, secretScanner
├── hooks/          # useTheme, useOnlineStatus, useKeyboardShortcuts
├── stores/         # useAppStore, useSettingsStore
├── types/          # entities.ts
└── styles/         # globals.css, print.css
```

## 4. Running Locally & Deployment
```bash
npm install
npm run dev        # Start local dev server
npm run test       # Run Vitest unit & integration suite
npm run build      # Type-check & build portable PWA to dist/
npm run preview    # Preview production build & Service Worker
```
To deploy to GitHub Pages (`m4gung.github.io/supernotes/`), build `dist/` and copy its contents to `/Users/agungmaulana/Projects/MY-PROJECTS/m4gung.github.io/supernotes/`.
