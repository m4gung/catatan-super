import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MarkdownPreview } from '@/components/markdown/MarkdownPreview';
import { db } from '@/database/db';

describe('Phase 3: MarkdownPreview & CodeBlockPro', () => {
  it('renders GFM, interactive checklists, wiki-links, and sanitizes script tags', () => {
    const onChange = vi.fn();
    const onWiki = vi.fn();

    render(
      <MarkdownPreview
        content={'# Hello\n- [ ] Check me\nLink: [[Target Note]]\n<script>alert(1)</script>'}
        onChangeContent={onChange}
        onWikiLinkClick={onWiki}
      />
    );

    expect(screen.getByText('Hello')).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(onChange).toHaveBeenCalledWith(
      '# Hello\n- [x] Check me\nLink: [[Target Note]]\n<script>alert(1)</script>'
    );

    fireEvent.click(screen.getByText(/Target Note/));
    expect(onWiki).toHaveBeenCalledWith('Target Note');
  });

  it('toggles the exact clicked checkbox when multiple checkboxes exist', () => {
    const onChange = vi.fn();
    render(
      <MarkdownPreview
        content={'- [ ] First\n- [ ] Second\n- [ ] Third'}
        onChangeContent={onChange}
      />
    );
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes[0]).toHaveAttribute('data-checkbox-line', '1');
    expect(boxes[1]).toHaveAttribute('data-checkbox-line', '2');
    expect(boxes[2]).toHaveAttribute('data-checkbox-line', '3');
    fireEvent.click(boxes[1]);
    expect(onChange).toHaveBeenCalledWith('- [ ] First\n- [x] Second\n- [ ] Third');
  });

  it('toggles the exact checkbox after blockquotes and indented code blocks', () => {
    const onChange = vi.fn();
    const md = [
      '> - [ ] Quoted task',
      '',
      '    - [ ] Indented code',
      '',
      '- [ ] Real first',
      '- [ ] Real second',
    ].join('\n');

    render(<MarkdownPreview content={md} onChangeContent={onChange} />);
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(3);
    expect(boxes[2]).toHaveAttribute('data-checkbox-line', '6');

    fireEvent.click(boxes[2]);
    expect(onChange).toHaveBeenCalledWith(
      [
        '> - [ ] Quoted task',
        '',
        '    - [ ] Indented code',
        '',
        '- [ ] Real first',
        '- [x] Real second',
      ].join('\n')
    );
  });

  it('renders JSON code block with Format JSON button', () => {
    render(<MarkdownPreview content={'```json\n{"hello":"world"}\n```'} />);
    expect(screen.getByText('json')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Format JSON'));
    expect(screen.getByText(/"hello"/)).toBeInTheDocument();
  });

  it('renders attachment:// images from IndexedDB without stripping protocol', async () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const getSpy = vi.spyOn(db.attachments, 'get').mockResolvedValue({
      id: 'att-123',
      noteId: null,
      projectId: null,
      fileName: 'shot.png',
      mimeType: 'image/png',
      fileSize: pngBytes.length,
      blob: new Blob([pngBytes], { type: 'image/png' }),
      checksum: 'abc',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn().mockReturnValue('blob:http://localhost/mock-img');
    URL.revokeObjectURL = vi.fn();

    render(<MarkdownPreview content={'![Screenshot](attachment://att-123)'} />);

    await waitFor(() => {
      const img = screen.getByAltText('Screenshot') as HTMLImageElement;
      expect(img.src).toBe('blob:http://localhost/mock-img');
    });

    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
    getSpy.mockRestore();
  });
});
