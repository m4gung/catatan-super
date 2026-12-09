import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '@/App';
import { db } from '@/database/db';

describe('Phase 2: Command Palette & Search', () => {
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

  it('opens Command Palette with Ctrl+K and searches notes', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByDisplayValue('Welcome to SuperNotes')).toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });

    const input = await screen.findByPlaceholderText('Search notes or run a command...');
    expect(input).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'Welcome' } });
    expect(screen.getAllByText('Welcome to SuperNotes').length).toBeGreaterThanOrEqual(1);
  });
});
