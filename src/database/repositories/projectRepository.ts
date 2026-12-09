import { v4 as uuidv4 } from 'uuid';
import { db } from '@/database/db';
import type { Project } from '@/types/entities';

export const projectRepository = {
  async getAll(): Promise<Project[]> {
    const all = await db.projects.toArray();
    return all.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async create(input: { name: string; description?: string; color?: string }): Promise<Project> {
    const now = Date.now();
    const project: Project = {
      id: uuidv4(),
      name: input.name.trim() || 'Untitled Project',
      description: input.description ?? '',
      isArchived: false,
      color: input.color ?? '#f59e0b',
      createdAt: now,
      updatedAt: now,
    };
    await db.projects.add(project);
    return project;
  },

  async update(
    id: string,
    patch: Partial<Pick<Project, 'name' | 'description' | 'isArchived' | 'color'>>
  ): Promise<void> {
    await db.projects.update(id, { ...patch, updatedAt: Date.now() });
  },

  async delete(id: string): Promise<void> {
    await db.transaction('rw', [db.projects, db.notes, db.codeSnippets], async () => {
      await db.notes.where('projectId').equals(id).modify({ projectId: null });
      await db.codeSnippets.where('projectId').equals(id).modify({ projectId: null });
      await db.projects.delete(id);
    });
  },
};
