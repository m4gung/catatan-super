import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { App } from '@/App';
import { db } from '@/database/db';

describe('Phase 1: App Shell & Welcome Note', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('renders 3-pane shell and seeds Welcome to SuperNotes on first launch', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Welcome to SuperNotes')).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { name: 'All Notes' })).toBeInTheDocument();
    expect(screen.getByText('Folders')).toBeInTheDocument();
    expect(screen.getByText('Diagram Studio')).toBeInTheDocument();
  });
});
