import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Archive,
  Bug,
  Database,
  FileCode,
  FolderKanban,
  Globe,
  Plus,
  Terminal,
  Trash2,
} from 'lucide-react';
import { db } from '@/database/db';
import { noteRepository, projectRepository } from '@/database/repositories';
import { useAppStore } from '@/stores/useAppStore';
import { cn } from '@/utils/cn';
import type { NoteFormat } from '@/types/entities';

interface DevTemplate {
  id: string;
  label: string;
  format: NoteFormat;
  tags: string[];
  icon: React.ComponentType<{ className?: string }>;
  content: string;
}

const DEV_TEMPLATES: DevTemplate[] = [
  {
    id: 'api-doc',
    label: 'API Documentation',
    format: 'technical-doc',
    tags: ['api', 'backend'],
    icon: Globe,
    content: `# API Endpoint: [Name]

- **Method:** \`POST\`
- **Endpoint:** \`/api/v1/resource\`
- **Auth:** Bearer JWT

## Request Headers
\`\`\`json
{
  "Content-Type": "application/json",
  "Authorization": "Bearer <token>"
}
\`\`\`

## Request Body
\`\`\`json
{
  "name": "example"
}
\`\`\`

## Response (200 OK)
\`\`\`json
{
  "status": "success",
  "data": {}
}
\`\`\`
`,
  },
  {
    id: 'db-note',
    label: 'Database & ERD Note',
    format: 'technical-doc',
    tags: ['database', 'sql'],
    icon: Database,
    content: `# Database Schema & Queries

## ERD Diagram
\`\`\`mermaid
erDiagram
    USERS ||--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
\`\`\`

## Useful Queries
\`\`\`sql
SELECT id, email, created_at
FROM users
WHERE active = true
ORDER BY created_at DESC
LIMIT 50;
\`\`\`
`,
  },
  {
    id: 'config-lib',
    label: 'Configuration Library',
    format: 'code',
    tags: ['config', 'devops'],
    icon: FileCode,
    content: `# Service Configuration

## docker-compose.yml
\`\`\`yaml
services:
  app:
    image: node:22-alpine
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
\`\`\`

## Environment Variables
| Variable | Required | Description |
| :--- | :--- | :--- |
| \`DATABASE_URL\` | Yes | Primary DB connection string |
`,
  },
  {
    id: 'troubleshooting',
    label: 'Troubleshooting Journal',
    format: 'technical-doc',
    tags: ['troubleshooting', 'bugfix'],
    icon: Bug,
    content: `# Troubleshooting: [Issue Summary]

- **Date:** ${new Date().toISOString().slice(0, 10)}
- **Severity:** Medium

## Problem Description
Describe what failed and under what conditions.

## Error Message
\`\`\`text
Paste stack trace or error log here
\`\`\`

## Root Cause
Explain why it happened.

## Solution & Code Fix
\`\`\`typescript
// Fixed implementation
\`\`\`
`,
  },
];

export function DeveloperWorkspaceView() {
  const projects = useLiveQuery(() => projectRepository.getAll(), []) ?? [];
  const allNotes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const { setActiveSection, setSelectedNoteId } = useAppStore();

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');

  const activeProjects = projects.filter((p) => !p.isArchived);
  const currentProject =
    activeProjects.find((p) => p.id === selectedProjectId) ?? activeProjects[0] ?? null;

  const projectNotes = currentProject
    ? allNotes.filter((n) => n.projectId === currentProject.id && n.deletedAt === null)
    : [];

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const created = await projectRepository.create({
      name: newProjectName,
      description: newProjectDesc,
    });
    setSelectedProjectId(created.id);
    setNewProjectName('');
    setNewProjectDesc('');
  };

  const handleCreateFromTemplate = async (tpl: DevTemplate) => {
    const created = await noteRepository.create({
      title: currentProject ? `${currentProject.name} — ${tpl.label}` : tpl.label,
      content: tpl.content,
      format: tpl.format,
      projectId: currentProject?.id ?? null,
      tags: tpl.tags,
    });
    setActiveSection('all');
    setSelectedNoteId(created.id);
  };

  return (
    <main className="flex-1 overflow-y-auto bg-stone-50/50 p-6 md:p-8 dark:bg-stone-950">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-2.5">
          <Terminal className="h-5 w-5 text-amber-500" />
          <div>
            <h1 className="text-xl font-bold text-stone-900 dark:text-stone-100">
              Developer Workspace
            </h1>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Organize engineering projects, API specs, database schemas, configs, and troubleshooting logs.
            </p>
          </div>
        </div>

        {/* Projects Section */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900 dark:text-stone-100">
              <FolderKanban className="h-4 w-4 text-amber-500" />
              Projects ({activeProjects.length})
            </h2>

            <form onSubmit={handleCreateProject} className="mt-3 space-y-2">
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="New project name..."
                className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="flex-1 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs dark:border-stone-700 dark:bg-stone-800"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </form>

            <div className="mt-4 space-y-1">
              {activeProjects.length === 0 ? (
                <p className="py-4 text-center text-xs text-stone-400">
                  Create a project to group technical docs.
                </p>
              ) : (
                activeProjects.map((p) => (
                  <div
                    key={p.id}
                    className={cn(
                      'group flex items-center justify-between rounded-lg px-3 py-2 text-xs',
                      currentProject?.id === p.id
                        ? 'bg-amber-500/15 font-semibold text-amber-700 dark:text-amber-300'
                        : 'hover:bg-stone-100 dark:hover:bg-stone-800'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProjectId(p.id)}
                      className="flex-1 truncate text-left"
                    >
                      {p.name}
                    </button>
                    <div className="hidden items-center gap-1 group-hover:flex">
                      <button
                        type="button"
                        title="Archive project"
                        onClick={() => void projectRepository.update(p.id, { isArchived: true })}
                        className="p-1 text-stone-400 hover:text-amber-500"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Delete project"
                        onClick={() => void projectRepository.delete(p.id)}
                        className="p-1 text-stone-400 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Developer Templates + Project Notes */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Create Technical Note {currentProject ? `in "${currentProject.name}"` : ''}
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {DEV_TEMPLATES.map((tpl) => {
                  const Icon = tpl.icon;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => void handleCreateFromTemplate(tpl)}
                      className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 text-left transition-colors hover:border-amber-400 hover:bg-amber-50/40 dark:border-stone-800 dark:hover:bg-amber-500/10"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                          {tpl.label}
                        </div>
                        <div className="text-[11px] text-stone-400">
                          {tpl.tags.map((t) => `#${t}`).join(' ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {currentProject && (
              <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-stone-800 dark:bg-stone-900">
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {currentProject.name} — Notes ({projectNotes.length})
                </h2>
                {currentProject.description && (
                  <p className="mt-1 text-xs text-stone-500">{currentProject.description}</p>
                )}
                <div className="mt-3 space-y-1.5">
                  {projectNotes.length === 0 ? (
                    <p className="text-xs text-stone-400">
                      No notes linked to this project yet. Use a template above to create one.
                    </p>
                  ) : (
                    projectNotes.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setActiveSection('all');
                          setSelectedNoteId(n.id);
                        }}
                        className="flex w-full items-center justify-between rounded-lg border border-stone-100 px-3 py-2 text-left text-xs hover:border-amber-300 dark:border-stone-800"
                      >
                        <span className="font-medium text-stone-800 dark:text-stone-200">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          {new Date(n.updatedAt).toLocaleDateString()}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
