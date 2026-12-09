import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { projectRepository, snippetRepository } from '@/database/repositories';
import { redactSecrets, scanSecrets } from '@/services/secretScanner';

describe('Phase 5: Developer Workspace, Snippets & Secret Scanner', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('creates, updates, archives, and deletes projects', async () => {
    const project = await projectRepository.create({
      name: 'Core API',
      description: 'Spring Boot service',
    });
    expect(project.isArchived).toBe(false);

    await projectRepository.update(project.id, { isArchived: true });
    const all = await projectRepository.getAll();
    expect(all[0].isArchived).toBe(true);

    await projectRepository.delete(project.id);
    expect(await projectRepository.getAll()).toHaveLength(0);
  });

  it('creates, favorites, and deletes code snippets', async () => {
    const snippet = await snippetRepository.create({
      title: 'Docker Healthcheck',
      language: 'yaml',
      code: 'healthcheck:\n  test: ["CMD", "curl", "-f", "http://localhost:8080/health"]',
    });
    await snippetRepository.update(snippet.id, { isFavorite: true });
    const all = await snippetRepository.getAll();
    expect(all).toHaveLength(1);
    expect(all[0].isFavorite).toBe(true);

    await snippetRepository.delete(snippet.id);
    expect(await snippetRepository.getAll()).toHaveLength(0);
  });

  it('detects and redacts secrets cleanly', () => {
    const raw = `Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig
AWS_KEY=AKIAIOSFODNN7EXAMPLE
api_key: "supersecretvalue123"`;

    const findings = scanSecrets(raw);
    expect(findings.length).toBeGreaterThanOrEqual(3);

    const redacted = redactSecrets(raw);
    expect(redacted).not.toContain('eyJhbGciOiJIUzI1NiJ9');
    expect(redacted).not.toContain('AKIAIOSFODNN7EXAMPLE');
    expect(redacted).not.toContain('supersecretvalue123');
    expect(redacted).toContain('[REDACTED');
  });
});
