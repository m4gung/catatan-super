import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/database/db';
import { noteRepository } from '@/database/repositories';
import { markdownToRichHtml } from '@/components/editor/RichTextEditor';
import { AI_PROVIDER_PRESETS, retrieveRelevantNotesContext } from '@/services/aiService';
import { backupToFirebase, restoreFromFirebase } from '@/services/firebaseSyncService';

describe('Live Markdown, AI Hub & Firebase Backup', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('preserves nested lists and checklists in markdownToRichHtml', () => {
    const html = markdownToRichHtml(
      ['# Title', '- Parent', '  - Child', '    - Grandchild', '- [ ] Root task', '  - [x] Nested task'].join('\n')
    );
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain(
      '<ul><li>Parent</li><ul><li>Child</li><ul><li>Grandchild</li></ul></ul></ul>'
    );
    expect(html).toContain('data-task="todo" data-level="0"');
    expect(html).toContain('data-task="done" data-level="1"');
  });

  it('retrieves relevant notes locally for AI RAG and exposes Ollama + cloud presets', async () => {
    expect(AI_PROVIDER_PRESETS.some((p) => p.id === 'ollama' && p.isLocal)).toBe(true);
    const n1 = await noteRepository.create({
      title: 'Kubernetes Deployment',
      content: 'Use helm upgrade and readiness probes for zero-downtime rollout.',
    });
    const n2 = await noteRepository.create({
      title: 'Grocery List',
      content: 'Milk and coffee beans.',
    });

    const ctx = retrieveRelevantNotesContext('kubernetes rollout', [n1, n2]);
    expect(ctx).toContain('Kubernetes Deployment');
    expect(ctx).not.toContain('Grocery List');
  });

  it('backs up and restores full SuperNotes bundle via Firebase Firestore REST', async () => {
    await noteRepository.create({ title: 'Firebase Note', content: 'Cloud backup test' });

    let storedPayload = '';
    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (_url, init) => {
      if (init?.method === 'PATCH') {
        const parsed = JSON.parse(String(init.body)) as {
          fields: { payloadJson: { stringValue: string } };
        };
        storedPayload = parsed.fields.payloadJson.stringValue;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          fields: { payloadJson: { stringValue: storedPayload } },
        }),
        { status: 200 }
      );
    }) as typeof fetch;

    try {
      const cfg = { projectId: 'demo-proj', apiKey: 'demo-key', userId: 'u1', idToken: 'tok-1' };
      const pushed = await backupToFirebase(cfg);
      expect(pushed.noteCount).toBe(1);

      await db.notes.clear();
      const restored = await restoreFromFirebase(cfg, 'overwrite');
      expect(restored.importedNotes).toBe(1);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
