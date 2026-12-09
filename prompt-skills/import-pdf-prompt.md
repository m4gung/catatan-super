# SUPERNOTES — ADVANCED PDF IMPORT & FIDELITY IMPROVEMENT

## ROLE
You are a Senior Frontend Engineer, PDF Processing Engineer, and Document Rendering Specialist.

Your task is to audit and improve the existing PDF import system in SuperNotes. The current PDF import result does not sufficiently match the original PDF document.

Do not simply extract raw text and create a plain Markdown note. Implement a reliable PDF import architecture that preserves the original document and provides a high-quality editable conversion option.

## 1. PDF IMPORT MODES

Implement two separate import modes:

### A. Original PDF Mode
- Preserve the original PDF file as an attachment.
- Display it using PDF.js.
- Maintain original page dimensions and aspect ratios.
- Preserve visual layout, fonts, images, tables, columns, colors, and page structure as rendered by the PDF.
- Support page navigation, zoom, fit-to-width, fit-to-page, text selection, text search, and printing.
- Support multi-page PDFs.
- Allow reopening the original PDF at any time.
- Never modify or replace the original file during conversion.

### B. Editable Document Conversion Mode
Convert PDF content into an editable SuperNotes document.

Attempt to preserve:
- Document title and headings.
- Paragraphs and text formatting.
- Text reading order.
- Numbered and bulleted lists.
- Tables and cell structures.
- Images and image positions where possible.
- Hyperlinks.
- Page breaks and section boundaries where practical.
- Headers and footers when detectable.

The conversion must not silently pretend that the output is identical to the original.

Show a conversion quality notice and allow users to compare the converted document with the original PDF.

## 2. PDF PROCESSING ENGINE

Use PDF.js as the primary PDF parsing and rendering engine.

Implement:
- Page-by-page processing.
- Text extraction with coordinates.
- Text item grouping into lines and paragraphs.
- Detection of text blocks and reading order.
- Font size and font style analysis.
- Image extraction where technically possible.
- Table detection and reconstruction.
- Multi-column layout detection.
- Page dimension and orientation detection.

Do not assume that the order of extracted text items is always the correct reading order.

Use page coordinates and layout analysis to reconstruct the document structure.

Keep the processing logic modular so the PDF engine can be improved or replaced later.

## 3. SCANNED PDF AND OCR

Detect PDFs that contain scanned images rather than selectable text.

If a page contains no meaningful extractable text:
- Offer OCR processing.
- Support Indonesian and English.
- Use Tesseract.js or another suitable OCR engine.
- Process pages individually.
- Preserve page references.
- Attempt to identify paragraphs, headings, and tables.
- Allow users to review OCR results before saving.

Clearly distinguish between extracted text and OCR-generated text.

## 4. TABLE RECONSTRUCTION

Table preservation is a high priority.

Implement table detection using:
- Text alignment.
- Repeated horizontal and vertical positions.
- Cell boundaries where available.
- Repeated column structures.
- Page layout analysis.

Convert detected tables into editable table structures.

If reliable reconstruction is not possible:
- Preserve the original page rendering.
- Show the extracted table content separately.
- Inform the user that manual correction may be required.

Never merge all table cells into an unstructured paragraph.

## 5. IMAGE AND LAYOUT PRESERVATION

- Extract embedded images where possible.
- Preserve image aspect ratios.
- Store extracted images in the SuperNotes attachment system.
- Maintain the relationship between images and their source pages.
- Do not discard images just because text extraction succeeds.
- Provide original page preview for visual comparison.

## 6. IMPORT PREVIEW AND REVIEW

Before saving the converted document, show an import preview with:

- Original PDF preview.
- Converted editable document preview.
- Page count.
- Extracted text count.
- Detected image count.
- Detected table count.
- OCR status.
- Processing warnings.
- Conversion quality assessment.

Allow users to choose:
- Save original PDF only.
- Convert to editable note only, while retaining the original as a source attachment.
- Save both original PDF and editable note.

## 7. STORAGE ARCHITECTURE

Use IndexedDB through Dexie.js.

Store:
- Original PDF binary as Blob.
- Converted note content.
- Extracted images as attachment Blobs.
- Source page references.
- Import metadata.
- Conversion warnings.
- Processing status.

Do not store large PDF files or image binaries as Base64 inside Markdown.

Ensure imported PDFs and their attachments are included in ZIP backup and restore.

## 8. PERFORMANCE

- Process large PDFs page by page.
- Avoid rendering every page at full resolution simultaneously.
- Use lazy rendering and virtualization where appropriate.
- Show progress indicators.
- Allow cancellation of long-running imports.
- Handle memory cleanup and PDF worker lifecycle.
- Prevent duplicate processing of the same file unnecessarily.
- Handle corrupted, encrypted, password-protected, and unsupported PDFs gracefully.

## 9. TECHNICAL REQUIREMENTS

Before implementing:
1. Inspect the existing PDF import implementation.
2. Identify why the current output differs from the original.
3. Inspect existing PDF.js integration and dependencies.
4. Reuse existing architecture where appropriate.
5. Do not introduce duplicate PDF processing systems.
6. Do not break existing notes, attachments, backup, or export features.

Use a modular architecture:
- PdfImportService
- PdfRendererService
- PdfTextExtractionService
- PdfLayoutAnalyzer
- PdfTableDetectionService
- PdfImageExtractionService
- PdfOcrService
- PdfConversionService
- PdfImportRepository

Adapt names to the existing project conventions rather than blindly creating duplicate classes.

## 10. ACCEPTANCE CRITERIA

The implementation is accepted only when:

1. Original PDF can be reopened and visually matches its source.
2. Multi-page PDFs render correctly.
3. Text-based PDFs produce editable content with reasonable reading order.
4. Scanned PDFs can use OCR.
5. Tables are not blindly converted into plain paragraphs.
6. Images are retained where extraction is supported.
7. Users can compare original and converted content.
8. Large PDFs do not freeze the application unnecessarily.
9. Import cancellation and error handling work.
10. Original files remain intact after conversion.
11. Backup and restore preserve original PDFs and extracted attachments.
12. Existing SuperNotes features continue working.

## FINAL INSTRUCTION

Start by auditing the current PDF import implementation. Explain the root causes of the fidelity problems, then implement improvements incrementally.

Do not merely change the UI or add a PDF preview while leaving the underlying extraction problems unresolved.

Prioritize original PDF fidelity first, then editable conversion quality.

Do not claim 100% layout preservation for editable conversion unless it has been verified through actual test documents.