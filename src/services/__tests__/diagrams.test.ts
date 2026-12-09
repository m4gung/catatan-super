import { beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/database/db';
import { diagramRepository } from '@/database/repositories/diagramRepository';
import { encodePlantUml, renderPlantUmlSvg } from '@/services/plantumlService';

describe('Phase 4: PlantUML & Diagram Cache', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
    vi.restoreAllMocks();
  });

  it('encodes PlantUML source deterministically', () => {
    const encoded = encodePlantUml('@startuml\nAlice -> Bob: Hi\n@enduml');
    expect(encoded).toBeTruthy();
    expect(typeof encoded).toBe('string');
  });

  it('requires explicit consent before fetching uncached PlantUML SVG, then caches offline', async () => {
    const source = '@startuml\nUser -> API: Request\n@enduml';

    const blocked = await renderPlantUmlSvg(source, {
      serverUrl: 'https://www.plantuml.com/plantuml',
      externalConsent: false,
    });
    expect(blocked.status).toBe('consent-required');

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<svg xmlns="http://www.w3.org/2000/svg"><text>OK</text></svg>', {
        status: 200,
      })
    );

    const rendered = await renderPlantUmlSvg(source, {
      serverUrl: 'https://www.plantuml.com/plantuml',
      externalConsent: true,
    });
    expect(rendered.status).toBe('ok');
    if (rendered.status === 'ok') {
      expect(rendered.svg).toContain('<svg');
      expect(rendered.fromCache).toBe(false);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second call must hit IndexedDB cache without network fetch
    const cached = await renderPlantUmlSvg(source, {
      serverUrl: '',
      externalConsent: false,
    });
    expect(cached.status).toBe('ok');
    if (cached.status === 'ok') {
      expect(cached.fromCache).toBe(true);
    }
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('saves and retrieves user diagrams via diagramRepository', async () => {
    const saved = await diagramRepository.saveDiagram({
      title: 'Auth Flow',
      type: 'mermaid',
      source: 'flowchart TD\nA-->B',
      cachedSvg: '<svg></svg>',
    });
    const list = await diagramRepository.getAll();
    expect(list.some((d) => d.id === saved.id && d.title === 'Auth Flow')).toBe(true);
  });
});
