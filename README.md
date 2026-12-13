# SuperNotes

An offline-first, cross-platform **Personal Notes & Developer Knowledge Management** app built with React, TypeScript, Vite, Dexie (IndexedDB), and Tauri v2. Works as a **Web PWA** and native **Desktop App** (macOS, Windows, Linux), with **Android & iOS** planned next.

## Key Features
- **Rich Text & Markdown Studio**: Switch seamlessly between **Rich Text WYSIWYG** (Obsidian-style live Markdown transformation, auto-pairing, Apple Notes-style multilevel `Tab`/`Shift+Tab` lists & nested checklists, contextual floating toolbar, and `/` slash commands), **Markdown** (CodeMirror 6), **Split**, **Preview**, and **Full-Screen** modes. Includes a hideable, mode-aware formatting toolbar, interactive line-accurate checklists, Code Blocks Pro, KaTeX math, Document Outline, reading time, and `[[Wiki-Links]]`.
- **SuperNotes AI Hub (Local-First + BYOK)**: Run **Ollama** or **LM Studio** 100% offline, or connect **OpenAI**, **OpenRouter**, **Groq**, **Anthropic Claude**, **Google Gemini**, or custom endpoints. Includes note summarization, grammar fix, task extraction, calculation generation, and **Local RAG** search across all notes.
- **Smart Calculation Engine**: Safe recursive-descent math parser (no `eval`) supporting inline `=` evaluation, reactive variables, percentages (`15% of 200`, `100 + 10%`), functions (`sum`, `avg`, `min`, `max`, `round`, `sqrt`), currency/units (`Rp`, `$`, `kg`, `hrs`), and live ```` ```calc ```` blocks.
- **Tasks Hub & Industry Templates**: Unified Tasks Hub aggregating checklists across all active notes, plus ready-to-use templates for UMKM Invoices, Project Sprints, Cornell Study Notes, Retail Inventory, and Technical ADRs.
- **Smart Notes & Nested Folders**: Recursive folders, drag-and-drop organization, pin, favorite, archive, Trash, duplicate, `#tags`, autosave, and version history.
- **Multi-Device Backup & Sync**: Portable `JSON` (with binary attachments), `Portable ZIP`, `AES-256-GCM .snbackup.enc`, `Markdown Folder ZIP` (preserving nested subfolders), **Desktop Sync Folder** (iCloud/Google Drive/OneDrive/Syncthing), Google Drive OAuth, and **Firebase Email/Password Auth + Client-Side AES-256-GCM Encrypted Firestore Backup/Restore**.
- **Encrypted Vault & Credential Storage**: Master Password + Recovery Key Vault (`AES-256-GCM` + `PBKDF2-SHA256` 600,000 iterations), in-memory DEK with inactivity & tab-hide auto-lock, individual **Locked Notes** (scrubbed plaintext at rest), dedicated **Encrypted Credential Records** (masked fields, reveal toggle, password generator, 30s clipboard auto-clear), and strict **AI/RAG Privacy Isolation** so locked/credential notes are never sent to AI or Firestore plaintext sync.
- **Customizable UI & Themes**: Choose between 5 templates (**Warm Paper**, **Nordic Slate**, **Forest Sage**, **Midnight Ink**, **Warm Sepia**), Light/Dark/System modes, 6 accent presets or any custom hex color, corner styles, and layout density in **Settings**.
- **Diagrams & Developer Workspace**: Offline Mermaid.js + PlantUML Studio, dedicated Project Workspace, Code Snippet Manager, and secret scanner/redactor.
- **Expert Import & Unified Export**: Import `.md`, `.txt`, `.html`, `.rtf`, `.pdf` (layout/table/image extraction + built-in PDF viewer + optional OCR), `.docx`, `.puml`, `.mmd`, images, and `.zip`. Export to Print/PDF (with diagrams), DOCX, HTML, HTML-ZIP, Markdown, TXT, and JSON.
- **Multi-Device Backup & Restore**: 100% portable backups across Web, Desktop, and Mobile (`JSON` with binary attachments, `Portable ZIP`, `AES-256-GCM .snbackup.enc`, and `Markdown Folder ZIP`), plus **Desktop Sync Folder** support (iCloud Drive, Google Drive Desktop, OneDrive, Dropbox, Syncthing).

## Download Desktop & Mobile Apps

Prebuilt installers (when pushed to `releases/` or via GitHub Releases):
- **macOS (Apple Silicon)**: [SuperNotes_0.1.0_aarch64.dmg](./releases/desktop/SuperNotes_0.1.0_aarch64.dmg)
- **Android (Universal APK)**: [SuperNotes_0.1.0_universal-unsigned.apk](./releases/mobile/SuperNotes_0.1.0_universal-unsigned.apk) *(enable "Install unknown apps" or sign with your keystore for Play Store release)*
- **iOS**: Xcode project generated at `src-tauri/gen/apple/supernotes.xcodeproj` (run `npm run tauri:ios:dev` or open in Xcode to run on Simulator / sign for device).
- **Windows (`.msi` / `.exe`) & Linux (`.AppImage` / `.deb`)**: Generated automatically via [`.github/workflows/release-desktop.yml`](./.github/workflows/release-desktop.yml) on GitHub Releases (`v*` tag or manual `workflow_dispatch`).
- **Web PWA**: Hosted on GitHub Pages (`m4gung.github.io/supernotes/`) and installable offline directly from Chrome, Edge, or Safari.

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
