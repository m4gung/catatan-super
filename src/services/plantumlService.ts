import plantumlEncoder from 'plantuml-encoder';
import { diagramRepository } from '@/database/repositories/diagramRepository';

export const DEFAULT_PUBLIC_PLANTUML_SERVER = 'https://www.plantuml.com/plantuml';

export type PlantUmlRenderResult =
  | { status: 'ok'; svg: string; encoded: string; fromCache: boolean }
  | { status: 'consent-required'; encoded: string }
  | { status: 'error'; message: string; encoded: string };

export function encodePlantUml(source: string): string {
  return plantumlEncoder.encode(source.trim());
}

export async function renderPlantUmlSvg(
  source: string,
  options: { serverUrl: string; externalConsent: boolean }
): Promise<PlantUmlRenderResult> {
  const trimmed = source.trim();
  if (!trimmed) {
    return { status: 'error', message: 'PlantUML source is empty.', encoded: '' };
  }

  const encoded = encodePlantUml(trimmed);

  // 1. Offline-first: return cached SVG from IndexedDB if available
  const cached = await diagramRepository.findCachedSvg('plantuml', trimmed);
  if (cached) {
    return { status: 'ok', svg: cached, encoded, fromCache: true };
  }

  // 2. Never transmit private source without explicit consent
  if (!options.externalConsent || !options.serverUrl.trim()) {
    return { status: 'consent-required', encoded };
  }

  // 3. Fetch SVG from configured server (local Docker or PlantUML server)
  const baseUrl = options.serverUrl.trim().replace(/\/+$/, '');
  const url = `${baseUrl}/svg/${encoded}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      return {
        status: 'error',
        message: `PlantUML server returned HTTP ${res.status}`,
        encoded,
      };
    }
    const svg = await res.text();
    if (!svg.includes('<svg')) {
      return {
        status: 'error',
        message: 'Invalid SVG response from PlantUML server.',
        encoded,
      };
    }
    await diagramRepository.cacheSvg('plantuml', trimmed, svg);
    return { status: 'ok', svg, encoded, fromCache: false };
  } catch (err) {
    return {
      status: 'error',
      message:
        err instanceof Error
          ? err.message
          : 'Network error while rendering PlantUML diagram (offline?).',
      encoded,
    };
  }
}
