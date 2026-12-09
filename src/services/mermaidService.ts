import { diagramRepository } from '@/database/repositories/diagramRepository';

let renderCounter = 0;

export interface MermaidRenderResult {
  svg: string;
  fromCache: boolean;
}

export async function renderMermaidSvg(
  source: string,
  isDark: boolean
): Promise<MermaidRenderResult> {
  const trimmed = source.trim();
  if (!trimmed) {
    throw new Error('Mermaid diagram source is empty.');
  }

  try {
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({
      startOnLoad: false,
      theme: isDark ? 'dark' : 'default',
      securityLevel: 'strict',
    });

    const id = `supernotes-mermaid-${Date.now()}-${++renderCounter}`;
    const { svg } = await mermaid.render(id, trimmed);
    await diagramRepository.cacheSvg('mermaid', trimmed, svg);
    return { svg, fromCache: false };
  } catch (err) {
    const cached = await diagramRepository.findCachedSvg('mermaid', trimmed);
    if (cached) {
      return { svg: cached, fromCache: true };
    }
    throw err instanceof Error ? err : new Error('Failed to render Mermaid diagram.');
  }
}
