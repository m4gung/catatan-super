
# 3. Prompt tambahan untuk AI Coding Agent

<WritingBlock id="73185" variant="document"># SUPERNOTES — IMAGE INSERTION & IMAGE MANAGEMENT MODULE

Implement a complete image insertion and management system integrated with Smart Notes, Markdown Studio, and Document Studio.

## A. IMAGE INSERTION

Support inserting images through:

1. Upload from local device.
2. Drag and drop into editor.
3. Copy and paste from clipboard.
4. Insert from image URL.
5. Select from existing image gallery.
6. Import multiple images.
7. Capture image from clipboard where supported.

Supported formats:
- PNG
- JPG
- JPEG
- WEBP
- GIF
- SVG (sanitized before rendering).

## B. IMAGE EDITOR

When an image is selected, display an image toolbar.

Features:
- Resize image.
- Set image width and height.
- Maintain aspect ratio.
- Align left, center, and right.
- Add caption.
- Edit alt text.
- Add image title.
- Replace image.
- Delete image.
- Open full-size preview.

Provide responsive image rendering.

## C. MARKDOWN INTEGRATION

Support standard Markdown image syntax:

![Description](attachments/example.png)

Requirements:
- Preserve Markdown compatibility.
- Automatically insert image references at the current cursor position.
- Use relative paths when exporting a Markdown folder.
- Resolve relative image paths during Markdown import.
- Display image previews in live preview.
- Preserve image references when editing existing Markdown documents.

For standalone Markdown exports, include referenced images in an attachments folder.

## D. IMAGE STORAGE

Use IndexedDB and Dexie.js.

Create an Attachment entity containing:

- id
- fileName
- mimeType
- fileSize
- blob
- width
- height
- createdAt
- updatedAt
- noteId
- projectId
- checksum

Store image binary data separately from note content.

Use UUID-based attachment identifiers.

Do not store large Base64 image strings directly in note content.

## E. IMAGE OPTIMIZATION

Implement:
- Image dimension detection.
- Optional image compression.
- Thumbnail generation.
- Lazy loading.
- Image preview caching.
- Configurable quality.
- Original image preservation.

Do not automatically degrade original images.

Allow users to select:
- Original quality.
- High quality.
- Optimized quality.

## F. IMAGE GALLERY

Build a dedicated Image Manager.

Features:
- Grid and list view.
- Image search.
- Filter by file type.
- Filter by project.
- Sort by date and size.
- Preview image.
- Copy image reference.
- Rename attachment.
- Delete attachment.
- Find notes referencing an image.

Prevent deleting attachments that are still referenced by notes without explicit confirmation.

## G. DOCUMENT EXPORT

PDF:
- Embed images.
- Preserve aspect ratio.
- Support captions.
- Prevent unwanted image cropping.
- Handle page breaks.

DOCX:
- Embed supported image formats.
- Preserve dimensions.
- Support captions.
- Preserve image alignment.

Markdown:
- Export referenced image files.
- Generate relative image paths.
- Preserve folder structure.

## H. GOOGLE DRIVE BACKUP

Include all image attachments in ZIP backups.

Preserve:
- Original filenames.
- Attachment IDs.
- MIME types.
- Relationships.
- Metadata.
- Image binary data.

Verify attachment integrity during restore.

## I. SECURITY

- Validate MIME types and file signatures.
- Enforce configurable file size limits.
- Sanitize SVG.
- Prevent script execution.
- Do not automatically load potentially unsafe remote images.
- Provide clear external-image privacy warnings.
- Never upload images without user authorization.

## J. ACCEPTANCE CRITERIA

- Images can be inserted from local files.
- Images can be pasted from clipboard.
- Drag and drop works.
- Images can be resized.
- Images appear correctly in Markdown preview.
- Image references survive application restart.
- Images are included in backup.
- Images restore correctly.
- PDF and DOCX exports preserve images.
- Markdown export includes image attachments.
- Unused attachments can be identified.
- No broken image references after moving notes between folders.

Integrate this module into the existing SuperNotes architecture without breaking Markdown compatibility or existing notes.</WritingBlock>

# 4. Satu hal yang sangat penting: penyimpanan gambar

Saya merekomendasikan gambar disimpan sebagai Blob di IndexedDB, bukan Base64 di dalam teks Markdown. IndexedDB memang dirancang untuk menyimpan data terstruktur dan binary seperti file maupun gambar. <Cite refs={["turn932888search10"]}/>

Dengan demikian, SuperNotes dapat:
- Menampilkan gambar tanpa membebani isi catatan.
- Mengelola gambar secara terpusat.
- Melakukan backup gambar.
- Menggunakan ulang gambar di beberapa catatan.
- Mengekspor Markdown beserta attachment.

**Rekomendasi akhir:** Jadikan fitur gambar sebagai bagian inti Markdown Studio, bukan fitur tambahan yang terpisah. Jadi pengalaman menulisnya bisa senyaman Apple Notes, tetapi tetap mempertahankan fleksibilitas file Markdown seperti Obsidian.