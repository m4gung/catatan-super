# SuperNotes — Project Status

Last Updated: 2026-12-11

| Phase | Title | Status | Notes / Verification |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Foundation, PWA Shell & Database Schema | `Done` | Vite + React + TS + Tailwind v4 + Dexie v1 + Workbox PWA (`4/4` tests) |
| **Phase 2** | Core Notes, Tags, Version History & Command Palette | `Done` | Duplicate, archive, version snapshots, `Cmd/Ctrl+K` (`6/6` tests) |
| **Phase 3** | Markdown Studio & Code Blocks Pro | `Done` | CodeMirror 6, KaTeX, checklists, CodeBlockPro, `.md` import/export (`12/12` tests) |
| **Phase 4** | Diagram Studio (PlantUML & Mermaid) | `Done` | Offline Mermaid, PlantUML encoder + consent + cache (`15/15` tests) |
| **Phase 5** | Developer Workspace & Code Snippet Manager | `Done` | Projects, tech templates, Snippets, secret scanner (`18/18` tests) |
| **Phase 6** | Document Studio (PDF, DOCX, MD, TXT) | `Done` | `@media print`, `docx` generator + diagram PNG embed (`20/20` tests) |
| **Phase 7** | Knowledge Management, Daily Notes & Graph View | `Done` | Backlinks, Related Notes, Daily Notes, Graph, Templates (`22/22` tests) |
| **Phase 8** | Backup/Restore (JSON & ZIP) & Lazy Loading | `Done` | Full JSON backup/restore, `.zip` MD export, `React.lazy` (`25/25` tests) |
| **Phase 9** | Image Insertion & Image Management Module | `Done` | Dexie v2 Blob attachments, paste/drag-drop, gallery, resize toolbar (`28/28` tests) |
| **Phase 10** | Universal Import Center (PDF/DOCX/HTML/RTF/OCR) | `Done` | `pdfjs-dist`, `mammoth`, `turndown`, optional `tesseract.js` OCR (`31/31` tests) |
| **Phase 11** | Portable Encrypted ZIP, Google Drive & Firebase | `Done` | AES-256-GCM ZIP, Google OAuth + Drive API, optional Firestore sync (`34/34` tests) |
| **Phase 12** | GitHub Pages Build & `m4gung.github.io` Integration | `Done` | `base: './'`, copied `dist/` to `m4gung.github.io/supernotes/`, searchable card added |
| **Phase 13** | Nested Folders, Drag-Drop & Expert PDF Import | `Done` | Recursive tree folders, drag-drop notes/folders, PDF layout/table/image extractor + `PdfViewer` (`39/39` tests) |
| **Phase 14** | Binary JSON Backup & Markdown Folder ZIP Restore | `Done` | `dataBase64` attachments in JSON backup + `restoreMarkdownFolderZip` (`40/40` tests) |
| **Phase 15** | Unified Document Export Engine (`export-file-prompt`) | `Done` | Shared Document AST, Export Validation, 10 Export Templates, HTML/HTML-ZIP/DOCX/TXT/PDF/JSON |
| **Phase 16** | Tauri v2 Desktop Foundation (macOS, Windows, Linux) | `Done` | `src-tauri/` Rust host, `dialog`/`fs`/`opener` plugins, native icons, `tauri:dev` & `tauri:build` |
| **Phase 17** | Cross-Platform Multi-Device Backup & Sync | `Done` | `platformFileService` (Web/Desktop/Mobile I/O), `sourcePlatform` manifest, Desktop Sync Folder (iCloud/Drive/OneDrive/Syncthing) |
| **Phase 18** | Multi-OS Desktop CI/CD Pipeline | `Done` | `.github/workflows/release-desktop.yml` for macOS Universal, Windows (`.msi`/`.exe`), Linux (`.AppImage`/`.deb`) |
| **Phase 19** | Universal Productivity Upgrade (Rich Text, Smart Calc & Tasks Hub) | `Done` | Rich Text WYSIWYG mode (`turndown`), mode-aware hideable toolbar, Floating Toolbar, Slash Menu (`/`), safe `calculationEngine` + `calc` blocks, Tasks Hub, Document Outline, Industry Templates, macOS `.dmg` in `releases/desktop/` (`16/16` test files, `51/51` tests) |
| **Phase 20** | Obsidian Live Markdown, Apple Notes Lists, AI Hub & Firebase Backup | `Done` | Live Markdown shortcuts & auto-pair in Rich mode, multilevel Tab/Shift+Tab lists & nested checklists, Local Ollama + Multi-Provider BYOK AI Hub + Local RAG, Firebase Email/Password Auth & Firestore Backup/Restore (`17/17` test files, `54/54` tests) |
| **Phase 21** | Mobile Apps (Android & iOS) | `Done` | Safe-area insets (`env(safe-area-inset-*)`), Tauri v2 Android APK (`releases/mobile/SuperNotes_0.1.0_universal-unsigned.apk`), iOS Xcode project (`src-tauri/gen/apple/supernotes.xcodeproj`) verified via `cargo check --target aarch64-apple-ios` |
| **Phase 22** | Encrypted Vault, Credential Records, AI Isolation & Firebase E2EE | `Done` | AES-256-GCM + PBKDF2-SHA256 (600,000 iter) Vault, Recovery Key, auto-lock, Encrypted Locked Notes & `CredentialRecordEditor` (30s clipboard auto-clear), strict AI/RAG exclusion, client-side encrypted Firebase Backup (`18/18` test files, `61/61` tests) |
