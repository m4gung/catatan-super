import type { AccentColorPreset, UiDensity, UiRadius, UiTemplate } from '@/types/entities';

export interface TemplateSwatch {
  bgApp: string;
  bgSidebar: string;
  bgPanel: string;
  border: string;
}

export interface UiTemplateDefinition {
  id: UiTemplate;
  name: string;
  description: string;
  light: TemplateSwatch;
  dark: TemplateSwatch;
}

export const UI_TEMPLATES: UiTemplateDefinition[] = [
  {
    id: 'paper',
    name: 'Warm Paper',
    description: 'Warm stone surfaces for everyday writing',
    light: { bgApp: '#fafaf9', bgSidebar: '#f5f5f4', bgPanel: '#ffffff', border: '#e7e5e4' },
    dark: { bgApp: '#141413', bgSidebar: '#1c1c1a', bgPanel: '#1f1f1d', border: '#2e2e2b' },
  },
  {
    id: 'slate',
    name: 'Nordic Slate',
    description: 'Crisp cool-slate workspace for technical docs',
    light: { bgApp: '#f8fafc', bgSidebar: '#f1f5f9', bgPanel: '#ffffff', border: '#e2e8f0' },
    dark: { bgApp: '#0b1120', bgSidebar: '#111827', bgPanel: '#172033', border: '#263248' },
  },
  {
    id: 'sage',
    name: 'Forest Sage',
    description: 'Calm botanical neutrals easy on the eyes',
    light: { bgApp: '#f6f8f6', bgSidebar: '#eef2ee', bgPanel: '#ffffff', border: '#dce4dc' },
    dark: { bgApp: '#101612', bgSidebar: '#161f19', bgPanel: '#1b261f', border: '#2a382f' },
  },
  {
    id: 'midnight',
    name: 'Midnight Ink',
    description: 'Pure neutral monochrome with sharp contrast',
    light: { bgApp: '#ffffff', bgSidebar: '#f4f4f5', bgPanel: '#ffffff', border: '#e4e4e7' },
    dark: { bgApp: '#09090b', bgSidebar: '#121215', bgPanel: '#18181b', border: '#27272a' },
  },
  {
    id: 'sepia',
    name: 'Warm Sepia',
    description: 'Bookish cream palette for long reading sessions',
    light: { bgApp: '#fbf7ef', bgSidebar: '#f4ede0', bgPanel: '#fffcf5', border: '#e6dcc8' },
    dark: { bgApp: '#1a1612', bgSidebar: '#231e18', bgPanel: '#29231c', border: '#3c3329' },
  },
];

export interface AccentPresetDefinition {
  id: Exclude<AccentColorPreset, 'custom'>;
  label: string;
  lightHex: string;
  darkHex: string;
}

export const ACCENT_PRESETS: AccentPresetDefinition[] = [
  { id: 'amber', label: 'Amber', lightHex: '#d97706', darkHex: '#f59e0b' },
  { id: 'indigo', label: 'Indigo', lightHex: '#4f46e5', darkHex: '#818cf8' },
  { id: 'emerald', label: 'Emerald', lightHex: '#059669', darkHex: '#34d399' },
  { id: 'rose', label: 'Rose', lightHex: '#e11d48', darkHex: '#fb7185' },
  { id: 'sky', label: 'Sky', lightHex: '#0284c7', darkHex: '#38bdf8' },
  { id: 'violet', label: 'Violet', lightHex: '#7c3aed', darkHex: '#a78bfa' },
];

export const UI_RADII: { id: UiRadius; label: string; hint: string }[] = [
  { id: 'sharp', label: 'Sharp', hint: '4px / 6px' },
  { id: 'balanced', label: 'Balanced', hint: '8px / 12px' },
  { id: 'soft', label: 'Soft', hint: '12px / 16px' },
];

export const UI_DENSITIES: { id: UiDensity; label: string; hint: string }[] = [
  { id: 'compact', label: 'Compact', hint: 'More items in view' },
  { id: 'comfortable', label: 'Comfortable', hint: 'Breathing room' },
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [217, 119, 6];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function darkenHex(hex: string, amount = 0.12): string {
  const [r, g, b] = parseHexRgb(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n * (1 - amount))));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function resolveAccentTokens(
  preset: AccentColorPreset,
  customHex: string,
  isDark: boolean
) {
  const found = ACCENT_PRESETS.find((p) => p.id === preset);
  const primary =
    preset === 'custom'
      ? /^#[0-9a-fA-F]{6}$/.test(customHex)
        ? customHex
        : '#d97706'
      : isDark
        ? (found?.darkHex ?? '#f59e0b')
        : (found?.lightHex ?? '#d97706');

  const [r, g, b] = parseHexRgb(primary);
  const luminance = getRelativeLuminance(primary);
  const contrast = luminance > 0.42 ? '#111827' : '#ffffff';

  return {
    primary,
    hover: darkenHex(primary, 0.14),
    soft: `rgba(${r}, ${g}, ${b}, ${isDark ? 0.18 : 0.12})`,
    ring: `rgba(${r}, ${g}, ${b}, 0.35)`,
    contrast,
  };
}
