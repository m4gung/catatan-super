# SuperNotes — Project Overview

**SuperNotes** is an offline-first, cross-platform Personal Notes & Developer Knowledge Management application (Web PWA + Tauri v2 Desktop for macOS, Windows, and Linux, with Android & iOS planned). It combines clean note-taking ergonomics with developer-grade Markdown, PlantUML, Mermaid, Code Snippets, Image Management, Expert PDF/Document Import, Multi-Format Export, Knowledge Graph, customizable UI themes, and Multi-Device Portable Encrypted Backup.

## 1. Architecture & Tech Stack
- **Frontend**: React 19, TypeScript (`strict: true`), Vite 6, Tailwind CSS v4, Lucide Icons, Zustand.
- **Desktop Host**: Tauri v2 (`src-tauri/`) with `tauri-plugin-dialog`, `tauri-plugin-fs`, and `tauri-plugin-opener` for macOS, Windows, and Linux.
- **Editor & Markdown**: CodeMirror 6, `react-markdown`, `remark-gfm`, `remark-math`, `rehype-katex`, `rehype-sanitize`, `highlight.js`.
- **Diagrams**: Mermaid.js (100% offline SVG), PlantUML (`plantuml-encoder` + IndexedDB SVG cache + opt-in external/local server).
- **Storage**: IndexedDB via Dexie.js (`SuperNotesDB`) with repository pattern (`src/database/repositories/`) for 11 entities (`Note`, `Folder`, `Tag`, `Attachment`, `Project`, `CodeSnippet`, `Diagram`, `NoteVersion`, `Template`, `NoteLink`, `AppSettings`).
- **Documents & Backup**: `docx`, `jszip`, `pdfjs-dist`, `mammoth`, `turndown`, Web Crypto API (`AES-256-GCM`), `platformFileService` (unified Web/Desktop/Mobile file I/O), optional Google Drive & Firebase adapters.
- **PWA**: `vite-plugin-pwa` + Workbox service worker, `manifest.json`, `offline.html`, relative `./` base path for GitHub Pages subpath hosting.

## 2. Core Modules
1. **Smart Notes & Nested Folders**: CRUD, recursive nested folders, drag-and-drop notes/folders, pin, favorite, archive, soft-delete/restore (Trash), duplicate, `#tags`, autosave, version history, word/char count.
2. **Rich Text & Markdown Studio**: Seamless **Rich Text WYSIWYG** (Obsidian-style live Markdown input rules, auto-pairing, Apple Notes multilevel `Tab`/`Shift+Tab` lists & nested checklists, contextual floating selection toolbar, `/` slash command menu), CodeMirror 6 Markdown, Split View, Preview, and Full-Screen (`F11`), mode-aware hideable toolbar, Document Outline + reading time, Code Blocks Pro, KaTeX, and `[[Wiki-Links]]`.
3. **SuperNotes AI Hub & Smart Calculation Engine**: Universal multi-provider AI (`aiService.ts`, `AiAssistantPanel.tsx`, `AiSettingsSection.tsx`) supporting 100% offline Ollama/LM Studio, BYOK cloud providers (OpenAI, OpenRouter, Groq, Anthropic, Gemini), and Local RAG across notes, paired with a safe recursive-descent math parser (`calculationEngine.ts`), ```` ```calc ```` blocks, unified **Tasks Hub** (`TasksView.tsx`), and Industry Templates.
3. **Customizable UI & Theme Studio**: 5 surface templates (**Warm Paper**, **Nordic Slate**, **Forest Sage**, **Midnight Ink**, **Warm Sepia**), Light/Dark/System modes, 6 accent presets + custom hex color picker, corner style, layout density, and dynamic themed brand logo/favicon.
4. **Image Insertion & Management**: Local upload, clipboard paste, drag-drop, URL insert, IndexedDB Blob storage, quality presets, resize/align/caption toolbar, Image Gallery, and full PDF/DOCX/HTML/ZIP export integration.
5. **PlantUML & Mermaid Studio**: Dedicated editor + inline Markdown rendering, zoom, fullscreen, SVG/PNG/`.puml`/`.mmd` export, offline SVG cache.
6. **Developer Workspace & Snippets**: Project management, API docs, DB/ERD notes, Config Library, Troubleshooting Journal, Code Snippet Manager, and regex-based secret scanner & redactor.
7. **Universal Import Center**: Batch import for `.md`, `.txt`, `.html`, `.rtf`, `.pdf` (expert layout/table/image extraction + built-in `PdfViewer` + optional lazy OCR via Tesseract.js), `.docx` (Mammoth.js), `.puml`, `.mmd`, source code, images, and `.zip` archives.
8. **Unified Document Export Engine**: Shared Document AST, export validation, 10 export templates, multi-page Print/PDF (with rendered Mermaid & PlantUML diagrams), HTML, HTML-ZIP, DOCX, Markdown, TXT, and JSON.
9. **Knowledge Management**: Automatic `[[Wiki-Link]]` sync, Backlinks, Related Notes, Daily Notes (`YYYY-MM-DD`), interactive Knowledge Graph, and Template Center.
10. **Cross-Platform Multi-Device Backup & Sync**: Portable JSON backup (with `dataBase64` binary attachments), Portable ZIP & AES-256-GCM `.snbackup.enc`, Markdown Folder ZIP export/restore, Desktop Sync Folder (iCloud/Google Drive/OneDrive/Dropbox/Syncthing), plus optional Google OAuth + Drive & Firebase sync (with optional client-side AES-256-GCM passphrase encryption).
11. **Encrypted Vault & Private Credential Records**: Web Crypto `AES-256-GCM` + `PBKDF2-SHA256` (600,000 iterations) Master Password Vault (`cryptoService.ts`, `vaultService.ts`, `noteEncryptionService.ts`, `useVaultStore.ts`), Recovery Key, auto-lock on idle/tab-hide, individual Locked Notes, `CredentialRecordEditor` (masked fields, 30s clipboard auto-clear, password generator), and strict AI/RAG + unencrypted sync isolation.

## 3. Project Structure
```text
catatan-super/
├── public/icons/          # Adaptive SVG app icons (192px, 512px)
├── scripts/               # Cross-platform CLI helpers (run-tauri.mjs)
├── src-tauri/             # Tauri v2 Rust desktop host, capabilities, native icons
├── .github/workflows/     # Multi-OS desktop release CI (macOS, Windows, Linux)
└── src/
    ├── app/               # AppShell, Sidebar, NotesListPanel, NoteEditorPanel
    ├── components/        # editor, markdown, diagrams, pdf, common
    ├── constants/         # uiThemes.ts (templates, accents, contrast tokens)
    ├── features/          # attachments, developer-workspace, diagrams, documents,
    │                      # import-center, knowledge-graph, notes, settings, snippets, templates
    ├── database/          # db.ts, seed.ts, repositories/
    ├── services/          # markdown, plantuml, mermaid, documentExport, backup,
    │                      # cryptoBackup, platformFileService, image, importCenter, knowledge
    ├── hooks/             # useTheme, useOnlineStatus, useKeyboardShortcuts
    ├── stores/            # useAppStore, useSettingsStore
    ├── types/             # entities.ts, export.ts
    └── styles/            # globals.css, print.css
```

## 4. Running Locally & Deployment
```bash
npm install
npm run dev          # Start Web/PWA dev server
npm run test         # Run Vitest unit & integration suite
npm run build        # Type-check & build portable Web PWA to dist/
npm run preview      # Preview production build & Service Worker
npm run tauri:dev    # Launch Tauri Desktop app in dev mode (macOS/Windows/Linux)
npm run tauri:build  # Build native Desktop installer (.dmg, .msi/.exe, .AppImage/.deb)
```
- **GitHub Pages (`m4gung.github.io/supernotes/`)**: Build `dist/` via `npm run build` and copy its contents to `/Users/agungmaulana/Projects/MY-PROJECTS/m4gung.github.io/supernotes/`.
- **Desktop & Mobile Installers (`releases/`)**: `npm run tauri:build` outputs macOS `.app`/`.dmg` (`releases/desktop/SuperNotes_0.1.0_aarch64.dmg`); `npm run tauri:android:build -- --apk` outputs the Android APK (`releases/mobile/SuperNotes_0.1.0_universal-unsigned.apk`); `npm run tauri:ios:init` generates `src-tauri/gen/apple/supernotes.xcodeproj` for iOS.
- **Multi-OS Desktop Releases**: Tag a release (`v*`) or trigger `.github/workflows/release-desktop.yml` in GitHub Actions to build macOS Universal, Windows (`.msi`/`.exe`), and Linux (`.AppImage`/`.deb`) installers.
