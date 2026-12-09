# SUPERNOTES — PROFESSIONAL DOCUMENT EXPORT ENGINE
## PDF, DOCX, HTML, MARKDOWN & PRINT FIDELITY

### ROLE

You are a Senior Document Rendering Engineer, Frontend Architect, and Document Automation Specialist.

Your task is to audit, redesign, and improve the existing SuperNotes export system so exported documents accurately represent the content, structure, formatting, and visual hierarchy of the original Notes.

The output must look like a professionally formatted document, not raw Markdown converted into a file.

IMPORTANT:
- Do not only improve the export UI.
- Fix the actual document rendering and conversion pipeline.
- Preserve the original Notes content.
- Never silently omit unsupported content.
- Do not introduce duplicate export engines without first inspecting the existing architecture.

---

# 1. CORE OBJECTIVE

Build a unified Document Export Engine that converts SuperNotes into professional documents.

Supported export formats:

1. PDF
2. DOCX
3. Markdown (.md)
4. HTML
5. TXT
6. JSON
7. ZIP package containing Notes and attachments

All export formats must use a consistent interpretation of the source Note.

The exported document should preserve:
- Content.
- Heading hierarchy.
- Paragraphs.
- Text formatting.
- Lists.
- Tables.
- Images.
- Captions.
- Hyperlinks.
- Code blocks.
- Blockquotes.
- Mathematical expressions.
- Mermaid diagrams.
- PlantUML diagrams.
- Horizontal separators.
- Checklists.
- Internal links, where applicable.

---

# 2. UNIFIED DOCUMENT RENDERING ARCHITECTURE

Create a unified rendering pipeline.

Recommended architecture:

Note Content
    ↓
Markdown / Note Parser
    ↓
Normalized Document AST
    ↓
Document Layout Model
    ↓
Format-specific Renderer
    ├── PDF Renderer
    ├── DOCX Renderer
    ├── HTML Renderer
    ├── Markdown Exporter
    ├── TXT Exporter
    └── JSON Exporter

All renderers must consume the same normalized document structure.

Do not create separate Markdown parsers for each export format.

The rendering engine must understand SuperNotes-specific blocks and attachments.

Suggested modules:

- DocumentExportService
- DocumentParserService
- DocumentASTBuilder
- DocumentLayoutService
- PdfExportRenderer
- DocxExportRenderer
- HtmlExportRenderer
- MarkdownExportRenderer
- ImageResolverService
- DiagramExportService
- TableExportService
- ExportValidationService

Adapt these names to the existing project conventions.

---

# 3. PROFESSIONAL PDF EXPORT

PDF export is a high-priority feature.

## 3.1 Page Configuration

Support:

- A4 Portrait.
- A4 Landscape.
- A3 where appropriate.
- Letter.
- Legal.
- Custom page dimensions.
- Configurable margins.
- Page orientation.
- Page background.
- Header and footer.
- Page numbering.
- Document title.
- Author.
- Creation date.
- Table of contents.

Default configuration:

- Page size: A4.
- Orientation: Portrait.
- Margins: 20 mm.
- Font: Professional, readable typography.
- Consistent spacing and line height.
- White page background.
- Suitable contrast for printing.

## 3.2 Content Layout

Preserve the visual hierarchy of the original Note.

Heading styles:
- H1: Document title or main section.
- H2: Major section.
- H3: Subsection.
- H4–H6: Smaller hierarchy.

Paragraphs:
- Consistent line height.
- Proper paragraph spacing.
- Readable line length.
- Avoid awkward spacing.
- Preserve inline formatting.

Lists:
- Ordered lists.
- Unordered lists.
- Nested lists.
- Checklists.
- Consistent indentation and spacing.

Blockquotes:
- Distinct visual styling.
- Preserve text and nested content.

Horizontal rules:
- Render as proper document separators.

Links:
- Preserve hyperlink destinations.
- Use readable link styling.

## 3.3 Table Rendering

Tables must be rendered professionally.

Requirements:
- Preserve rows and columns.
- Preserve cell content.
- Support header rows.
- Support text alignment.
- Support cell backgrounds where supported.
- Support borders.
- Maintain column proportions.
- Wrap long text.
- Avoid text overflowing cell boundaries.
- Support tables spanning multiple pages.
- Repeat table headers on subsequent pages when supported.

Never flatten a table into plain text.

For wide tables:
- Offer landscape orientation.
- Support automatic table scaling.
- Allow configurable column widths.
- Prevent unreadable font scaling.

## 3.4 Image Rendering

Images must be embedded into the PDF.

Requirements:
- Resolve local IndexedDB attachments.
- Resolve relative Markdown image paths.
- Preserve aspect ratio.
- Prevent image stretching.
- Support configurable maximum width and height.
- Support image alignment.
- Support image captions.
- Support page-break controls.
- Handle large images without excessive memory usage.
- Maintain image quality appropriate for print.

If an image cannot be resolved, report it in the export validation result instead of silently omitting it.

## 3.5 Code Block Rendering

Code blocks are important for developer notes.

Requirements:
- Preserve source code.
- Preserve whitespace and indentation.
- Use monospace typography.
- Support syntax highlighting where possible.
- Use appropriate background and border.
- Wrap long lines or use controlled horizontal overflow.
- Prevent code text from being clipped.
- Avoid splitting code blocks awkwardly across pages.
- Provide optional language labels.
- Support long code blocks spanning multiple pages.

Do not remove or modify source code to make the layout look better.

## 3.6 Mermaid and PlantUML

Export diagrams as images or vector graphics.

Requirements:
- Render Mermaid diagrams before PDF generation.
- Render PlantUML diagrams before PDF generation.
- Prefer SVG when the PDF engine supports it reliably.
- Use PNG fallback when SVG compatibility is insufficient.
- Preserve diagram proportions.
- Center diagrams where appropriate.
- Add captions when configured.
- Support large diagrams with landscape pages.
- Never export an empty diagram placeholder without reporting the error.

Preserve original diagram source in the Note and backup.

## 3.7 Math Expressions

- Render supported mathematical expressions.
- Preserve inline and block equations.
- Use vector or high-resolution output where possible.
- Provide a readable fallback if rendering fails.

## 3.8 Page Break and Pagination

Implement intelligent pagination.

Requirements:
- Avoid splitting headings from their first paragraph.
- Avoid splitting captions from images.
- Avoid splitting table rows where practical.
- Avoid leaving a heading alone at the bottom of a page.
- Support explicit page breaks.
- Support section breaks.
- Prevent content clipping.
- Avoid unexpected blank pages.
- Support headers and footers.
- Support page numbers such as Page 1 of 10.

Use CSS paged-media rules or the selected PDF rendering engine's pagination capabilities. Verify actual output in the supported browsers.

---

# 4. PROFESSIONAL DOCX EXPORT

DOCX must be a real editable Word document, not a renamed HTML or PDF file.

Use a suitable DOCX generation library compatible with the current project.

Requirements:

## 4.1 Document Structure
- Proper Word heading styles.
- Normal paragraph styles.
- Lists and nested lists.
- Tables with editable cells.
- Images embedded in the document.
- Hyperlinks.
- Blockquotes.
- Page breaks.
- Headers and footers.
- Page numbering.
- Table of contents where supported.
- Document metadata.

## 4.2 Typography
- Use consistent fonts.
- Preserve heading hierarchy.
- Preserve bold, italic, underline, and strikethrough.
- Preserve readable paragraph spacing.
- Preserve inline code formatting.
- Use monospace styles for code blocks.

## 4.3 Tables
- Generate actual editable Word tables.
- Preserve rows and columns.
- Configure cell widths and alignment.
- Support header rows.
- Apply professional table styles.
- Prevent excessive table width.
- Configure repeating header rows where supported.

## 4.4 Images
- Embed images in the DOCX.
- Preserve aspect ratio.
- Support image alignment.
- Preserve captions.
- Avoid broken image references.

## 4.5 Code and Diagrams
- Preserve code as editable text.
- Apply monospace font and paragraph formatting.
- Embed Mermaid and PlantUML as images.
- Preserve original diagram source separately in the exported package or Note.

## 4.6 Compatibility
Test generated DOCX files in:
- Microsoft Word.
- LibreOffice Writer.
- Google Docs import, where practical.

Do not claim full compatibility until tested.

---

# 5. HTML EXPORT

Generate clean, portable HTML.

Requirements:
- Semantic HTML5.
- Proper headings.
- Responsive tables.
- Embedded or packaged images.
- Code styling.
- Diagram rendering.
- Print-friendly CSS.
- No dependency on the running SuperNotes application.
- Safe HTML sanitization.
- Preserve hyperlinks.

Offer:
- Single HTML file with embedded assets where practical.
- HTML folder package with separate attachments and CSS.

---

# 6. MARKDOWN AND TXT EXPORT

Markdown export:
- Preserve Markdown syntax.
- Preserve heading hierarchy.
- Preserve tables.
- Preserve code fences and language identifiers.
- Preserve links.
- Preserve image references.
- Preserve Mermaid and PlantUML source blocks.
- Use portable relative attachment paths.
- Include referenced attachments in ZIP export.

TXT export:
- Export readable plain text.
- Remove visual formatting without removing content.
- Preserve headings as readable text.
- Preserve list structure.
- Represent tables in a readable format.
- Include diagram source where relevant.

---

# 7. EXPORT PREVIEW STUDIO

Create a dedicated Export Preview interface.

Before downloading, users should be able to inspect the generated document.

Features:
- Live document preview.
- Page-by-page PDF preview.
- Zoom controls.
- Portrait/Landscape preview.
- Page size selector.
- Margin selector.
- Header/footer configuration.
- Page numbering.
- Table of contents configuration.
- Font and typography settings.
- Image sizing options.
- Background and color settings.
- Include/exclude metadata.
- Include/exclude attachments.
- Include/exclude diagrams.
- Export format selection.

Provide a clear separation between:
1. Note editor.
2. Export configuration.
3. Final document preview.

The preview must represent the actual export output as closely as possible.

Do not use a visually different preview implementation from the final renderer without validating consistency.

---

# 8. EXPORT TEMPLATES

Create reusable document templates:

1. Simple Notes.
2. Professional Report.
3. Technical Documentation.
4. Software Requirements Specification.
5. API Documentation.
6. Database Documentation.
7. Meeting Minutes.
8. Daily Journal.
9. Project Documentation.
10. Academic Document.
11. Troubleshooting Report.
12. Incident Report.
13. Architecture Documentation.
14. Project Proposal.

Each template should define:
- Typography.
- Heading styles.
- Paragraph spacing.
- Margins.
- Header/footer.
- Table styles.
- Code styles.
- Image styles.
- Page numbering.

Users can customize and save their own templates.

---

# 9. EXPORT QUALITY VALIDATION

Before generating the final file, validate:

- Empty or missing content.
- Unresolved images.
- Missing attachments.
- Invalid diagram source.
- Unsupported Markdown syntax.
- Empty tables.
- Extremely wide tables.
- Oversized images.
- Long code blocks.
- Broken hyperlinks.
- Invalid page configuration.

Show a validation summary.

Warnings must not silently remove content.

Allow users to proceed with warnings when appropriate.

---

# 10. EXPORT PERFORMANCE AND RELIABILITY

Requirements:
- Process large Notes efficiently.
- Avoid unnecessary repeated Markdown parsing.
- Cache reusable diagram rendering where safe.
- Manage image memory.
- Handle export cancellation.
- Show progress.
- Handle errors with useful messages.
- Do not freeze the editor.
- Clean up temporary object URLs and resources.
- Ensure generated files are valid and open correctly.

Do not upload user Notes to an external rendering service without explicit consent.

Prefer local processing.

---

# 11. AUTOMATED TESTING

Create test fixtures for:

1. Simple Markdown Note.
2. Long Note with many headings.
3. Nested lists.
4. Complex tables.
5. Multiple images.
6. Long code blocks.
7. Mermaid diagrams.
8. PlantUML diagrams.
9. Mathematical expressions.
10. Mixed Indonesian and English text.
11. Large multi-section technical documentation.
12. Notes with missing attachments.

For PDF:
- Validate page count.
- Validate page dimensions.
- Validate text extraction from generated PDF.
- Validate image presence.
- Validate table layout.
- Validate page overflow.
- Render PDF pages to images for visual regression testing.

For DOCX:
- Validate file structure.
- Validate document XML.
- Validate paragraphs and heading styles.
- Validate tables and embedded media.
- Verify that the file opens successfully in supported office applications.

Create automated tests for the normalized document model and each format renderer.

---

# 12. IMPLEMENTATION RULES

Before coding:

1. Inspect the current export implementation.
2. Identify the current PDF and DOCX generation libraries.
3. Identify why the exported content does not match the Notes.
4. Check how Markdown, images, diagrams, and attachments are stored.
5. Check existing import and export services.
6. Identify duplicated parsing and rendering logic.
7. Propose the smallest safe architecture improvement.

Then implement incrementally.

Do not:
- Rewrite the entire application unnecessarily.
- Break existing Notes.
- Remove existing features.
- Silently omit unsupported content.
- Hardcode export styling in multiple places.
- Claim that an export is complete without opening and inspecting the generated files.

---

# 13. ACCEPTANCE CRITERIA

The feature is complete only when:

- PDF looks professional and readable.
- DOCX remains editable.
- Heading hierarchy matches the Note.
- Tables remain structured and readable.
- Images are embedded correctly.
- Code blocks preserve their contents and formatting.
- Mermaid and PlantUML render correctly.
- Page breaks and pagination are reasonable.
- Headers and footers work.
- Preview is consistent with the final output.
- Exported documents open successfully.
- Large documents do not freeze the application.
- Missing assets are reported.
- Markdown export remains portable.
- Existing backup and restore features remain functional.

# FINAL COMMAND

Start with an audit of the current SuperNotes export engine.

First report:
1. Current export architecture.
2. Current libraries and dependencies.
3. Root causes of formatting problems.
4. Features that already work.
5. Features that need improvement.
6. Recommended implementation sequence.

Then implement the improvements in small, testable stages.

Prioritize output fidelity, document readability, editable DOCX structure, and reliability over adding more export options.

The final result must make SuperNotes capable of exporting professional documents suitable for technical documentation, project reports, business reports, and personal knowledge archives.