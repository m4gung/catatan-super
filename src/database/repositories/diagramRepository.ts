import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import type { Diagram, DiagramType } from '@/types/entities';

export async function hashDiagramSource(type: DiagramType, source: string): Promise<string> {
  const input = `${type}:${source.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for environments without SubtleCrypto
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export const diagramRepository = {
  async getAll(): Promise<Diagram[]> {
    return db.diagrams.orderBy('updatedAt').reverse().toArray();
  },

  async findCachedSvg(type: DiagramType, source: string): Promise<string | null> {
    const hash = await hashDiagramSource(type, source);
    const found = await db.diagrams.where('sourceHash').equals(hash).first();
    return found?.cachedSvg ?? null;
  },

  async cacheSvg(type: DiagramType, source: string, svg: string): Promise<void> {
    const hash = await hashDiagramSource(type, source);
    const existing = await db.diagrams.where('sourceHash').equals(hash).first();
    const now = Date.now();
    if (existing) {
      await db.diagrams.update(existing.id, { cachedSvg: svg, updatedAt: now });
      return;
    }
    await db.diagrams.add({
      id: uuidv4(),
      title: `Cached ${type.toUpperCase()}`,
      type,
      source,
      sourceHash: hash,
      cachedSvg: svg,
      noteId: null,
      createdAt: now,
      updatedAt: now,
    });
  },

  async saveDiagram(input: {
    id?: string;
    title: string;
    type: DiagramType;
    source: string;
    cachedSvg: string | null;
    noteId?: string | null;
  }): Promise<Diagram> {
    const now = Date.now();
    const sourceHash = await hashDiagramSource(input.type, input.source);
    if (input.id) {
      const existing = await db.diagrams.get(input.id);
      if (existing) {
        const updated: Diagram = {
          ...existing,
          title: input.title,
          type: input.type,
          source: input.source,
          sourceHash,
          cachedSvg: input.cachedSvg,
          updatedAt: now,
        };
        await db.diagrams.put(updated);
        return updated;
      }
    }
    const created: Diagram = {
      id: uuidv4(),
      title: input.title,
      type: input.type,
      source: input.source,
      sourceHash,
      cachedSvg: input.cachedSvg,
      noteId: input.noteId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    await db.diagrams.add(created);
    return created;
  },

  async delete(id: string): Promise<void> {
    await db.diagrams.delete(id);
  },
};
