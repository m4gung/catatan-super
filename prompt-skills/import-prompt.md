# SUPERNOTES — UNIVERSAL IMPORT CENTER

Build a complete Universal Import Center module.

## 1. SUPPORTED IMPORT FORMATS

Text and documentation:
- .md
- .markdown
- .txt
- .html
- .htm
- .rtf

Documents:
- .pdf
- .docx
- .doc (best-effort support; explain limitations)

Developer files:
- .puml
- .plantuml
- .mmd
- .json
- .xml
- .yaml
- .yml
- .sql
- .java
- .js
- .ts
- .tsx
- .jsx
- .css
- .html
- .sh
- .properties

Images:
- .png
- .jpg
- .jpeg
- .webp
- .gif
- .svg

## 2. IMPORT METHODS

Implement:
- File picker.
- Drag and drop.
- Multiple file selection.
- Folder import where browser supports it.
- Import ZIP archives.
- Import from local device.
- Import from Google Drive as an optional integration.

## 3. DOCUMENT PROCESSING

PDF:
- Use Mozilla PDF.js.
- Display PDF preview.
- Extract selectable text.
- Extract metadata where available.
- Preserve page numbers.
- Allow users to import as a document attachment or convert extracted text into a Markdown note.
- Detect scanned/image-only PDFs.
- Clearly indicate when OCR is needed.

DOCX:
- Use Mammoth.js or an appropriate DOCX parser.
- Extract paragraphs, headings, lists, and tables.
- Preserve basic formatting.
- Convert document content to Markdown.
- Show conversion preview before importing.

TXT:
- Read UTF-8 text.
- Support common text encodings where practical.
- Convert to a Markdown note.

HTML:
- Sanitize imported HTML.
- Remove scripts and dangerous elements.
- Preserve safe formatting.
- Convert HTML to Markdown.

RTF:
- Extract text and supported formatting.
- Preserve basic structure.

Images:
- Import as attachments.
- Generate previews and thumbnails.
- Allow embedding in Markdown notes.

PlantUML:
- Preserve original source.
- Open directly in PlantUML Studio.

Mermaid:
- Preserve original source.
- Open directly in Mermaid Studio.

Source code:
- Preserve original source.
- Detect programming language.
- Open in Code Snippet Manager.

## 4. OCR SUPPORT

Prepare optional OCR functionality for scanned PDFs and images.

Requirements:
- Detect documents without extractable text.
- Offer OCR when necessary.
- Support Indonesian and English.
- Allow users to review OCR output.
- Preserve original files.
- Never replace original documents automatically.

Use an offline-capable OCR solution where practical, such as Tesseract.js.

OCR must be optional because of processing time and application size.

## 5. IMPORT WORKFLOW

Implement this workflow:

1. User selects files.
2. Detect file formats.
3. Validate file types and sizes.
4. Read files locally.
5. Extract content when supported.
6. Display import preview.
7. Allow destination folder selection.
8. Allow tags and project assignment.
9. Allow users to choose:
   - Import as editable note.
   - Import as document attachment.
   - Import as code snippet.
   - Import as diagram.
10. Confirm import.
11. Save into IndexedDB.
12. Display import report.

## 6. IMPORT MANAGEMENT

Implement:
- Import history.
- Import progress.
- Cancel import.
- Retry failed import.
- Duplicate detection.
- Filename preservation.
- Original file preservation.
- Import error details.
- Batch import.

## 7. SECURITY

- Validate file signatures, not just extensions.
- Enforce configurable file-size limits.
- Sanitize HTML and SVG.
- Never execute imported scripts.
- Protect against ZIP bombs and path traversal.
- Process documents locally whenever possible.
- Never upload documents to external services without explicit permission.

## 8. ACCEPTANCE CRITERIA

- Markdown files can be imported and edited.
- PDF files can be previewed.
- Text-based PDFs can be converted to Markdown.
- Scanned PDFs can trigger optional OCR.
- DOCX files can be converted into editable notes.
- TXT files can be imported.
- PlantUML and Mermaid files open in their respective editors.
- Source code files open in the code editor.
- Multiple files can be imported.
- Import preview works.
- Original attachments remain available.
- Failed imports do not corrupt existing notes.
- All imported data persists offline.

Implement this module as a separate feature without breaking existing SuperNotes functionality.