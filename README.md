# SuperNotes

An offline-first, cross-platform **Personal Notes & Developer Knowledge Management** app built with React, TypeScript, Vite, Dexie (IndexedDB), and Tauri v2. Works as a **Web PWA** and native **Desktop App** (macOS, Windows, Linux), with **Android & iOS** planned next.

## Key Features
- **Smart Notes & Nested Folders**: Recursive folders, drag-and-drop organization, pin, favorite, archive, Trash, duplicate, `#tags`, autosave, and version history.
- **Markdown Studio**: CodeMirror 6 editor with Edit / Split / Preview / Full-Screen modes, selection-preserving formatting toolbar, interactive line-accurate checklists, Code Blocks Pro (syntax highlight, copy, Format JSON), KaTeX math, and `[[Wiki-Links]]`.
- **Customizable UI & Themes**: Choose between 5 templates (**Warm Paper**, **Nordic Slate**, **Forest Sage**, **Midnight Ink**, **Warm Sepia**), Light/Dark/System modes, 6 accent presets or any custom hex color, corner styles, and layout density in **Settings**.
- **Diagrams & Developer Workspace**: Offline Mermaid.js + PlantUML Studio, dedicated Project Workspace, Code Snippet Manager, and secret scanner/redactor.
- **Expert Import & Unified Export**: Import `.md`, `.txt`, `.html`, `.rtf`, `.pdf` (layout/table/image extraction + built-in PDF viewer + optional OCR), `.docx`, `.puml`, `.mmd`, images, and `.zip`. Export to Print/PDF (with diagrams), DOCX, HTML, HTML-ZIP, Markdown, TXT, and JSON.
- **Multi-Device Backup & Restore**: 100% portable backups across Web, Desktop, and Mobile (`JSON` with binary attachments, `Portable ZIP`, `AES-256-GCM .snbackup.enc`, and `Markdown Folder ZIP`), plus **Desktop Sync Folder** support (iCloud Drive, Google Drive Desktop, OneDrive, Dropbox, Syncthing).

## Prerequisites
- **Web / PWA**: Node.js 20+ and npm.
- **Desktop (Tauri v2)**: Rust (`rustc` & `cargo` via [rustup](https://rustup.rs/)), plus platform WebView/SDK tools (Xcode Command Line Tools on macOS; WebView2 + MSVC on Windows; `libwebkit2gtk-4.1-dev` on Linux).

## Getting Started

```bash
# Install dependencies
npm install

# Run Web PWA in dev mode
npm run dev

# Run unit & integration tests
npm run test

# Type-check and build Web PWA (output in dist/)
npm run build

# Run Desktop app (Tauri v2) in dev mode
npm run tauri:dev

# Build native Desktop installer (.dmg, .msi/.exe, .AppImage/.deb)
npm run tauri:build
```

## Keyboard Shortcuts
| Action | Shortcut |
| :--- | :--- |
| Command Palette | `Ctrl/Cmd + K` |
| New Note | `Ctrl/Cmd + N` |
| Search Notes & Tags | `Ctrl/Cmd + Shift + F` |
| Save Snapshot | `Ctrl/Cmd + S` |
| Toggle Edit / Split | `Ctrl/Cmd + E` |
| Toggle Preview | `Ctrl/Cmd + Shift + M` |
| Toggle Full-Screen | `Ctrl/Cmd + Shift + Enter` / `F11` |
| Diagram Studio | `Ctrl/Cmd + Shift + D` |
| Import Center | `Ctrl/Cmd + Shift + I` |
| Bold / Italic | `Ctrl/Cmd + B` / `Ctrl/Cmd + I` |

## Documentation
- [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) — Architecture, modules, and project layout.
- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — Phase-by-phase progress (Phases 1–18 Done, Phase 19 Mobile Apps Planned).
