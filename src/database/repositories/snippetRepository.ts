import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import type { CodeSnippet } from '@/types/entities';

export const snippetRepository = {
  async getAll(): Promise<CodeSnippet[]> {
    const all = await db.codeSnippets.toArray();
    return all.sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });
  },

  async create(input: {
    title: string;
    language: string;
    code: string;
    description?: string;
    tags?: string[];
    projectId?: string | null;
  }): Promise<CodeSnippet> {
    const now = Date.now();
    const snippet: CodeSnippet = {
      id: uuidv4(),
      title: input.title.trim() || 'Untitled Snippet',
      description: input.description ?? '',
      language: input.language || 'typescript',
      code: input.code,
      tags: input.tags ?? [],
      projectId: input.projectId ?? null,
      isFavorite: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.codeSnippets.add(snippet);
    return snippet;
  },

  async update(
    id: string,
    patch: Partial<
      Pick<CodeSnippet, 'title' | 'description' | 'language' | 'code' | 'tags' | 'projectId' | 'isFavorite'>
    >
  ): Promise<void> {
    await db.codeSnippets.update(id, { ...patch, updatedAt: Date.now() });
  },

  async delete(id: string): Promise<void> {
    await db.codeSnippets.delete(id);
  },
};
