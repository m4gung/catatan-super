import { useEffect } from 'react';
import { resolveAccentTokens, UI_TEMPLATES } from '@/constants/uiThemes';
import { useSettingsStore } from '@/stores/useSettingsStore';

function buildThemedIconDataUrl(
  accentHex: string,
  cardHex: string,
  headerHex: string,
  lineHex: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192" fill="none"><rect width="192" height="192" rx="42" fill="${accentHex}"/><rect x="38" y="32" width="116" height="128" rx="16" fill="${cardHex}"/><path d="M38 48C38 39.1634 45.1634 32 54 32H138C146.837 32 154 39.1634 154 48V64H38V48Z" fill="${headerHex}"/><rect x="56" y="84" width="80" height="10" rx="5" fill="${lineHex}"/><rect x="56" y="106" width="64" height="10" rx="5" fill="${lineHex}"/><rect x="56" y="128" width="48" height="10" rx="5" fill="${accentHex}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function useTheme(): void {
  const theme = useSettingsStore((s) => s.settings.theme);
  const uiTemplate = useSettingsStore((s) => s.settings.uiTemplate ?? 'paper');
  const accentColor = useSettingsStore((s) => s.settings.accentColor ?? 'amber');
  const customAccentHex = useSettingsStore((s) => s.settings.customAccentHex ?? '#f59e0b');
  const uiRadius = useSettingsStore((s) => s.settings.uiRadius ?? 'balanced');
  const uiDensity = useSettingsStore((s) => s.settings.uiDensity ?? 'comfortable');

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const isDark = theme === 'dark' || (theme === 'system' && media.matches);
      root.classList.toggle('dark', isDark);
      root.dataset.uiTemplate = uiTemplate;
      root.dataset.uiRadius = uiRadius;
      root.dataset.uiDensity = uiDensity;

      const tokens = resolveAccentTokens(accentColor, customAccentHex, isDark);
      root.style.setProperty('--accent-primary', tokens.primary);
      root.style.setProperty('--accent-hover', tokens.hover);
      root.style.setProperty('--accent-soft', tokens.soft);
      root.style.setProperty('--accent-ring', tokens.ring);
      root.style.setProperty('--accent-contrast', tokens.contrast);
      root.style.setProperty('--accent-amber', tokens.primary);
      root.style.setProperty('--accent-amber-hover', tokens.hover);
      // Sync Tailwind v4 amber tokens so all icons, badges, checkboxes, and active states follow the selected accent
      root.style.setProperty('--color-amber-300', tokens.primary);
      root.style.setProperty('--color-amber-400', tokens.primary);
      root.style.setProperty('--color-amber-500', tokens.primary);
      root.style.setProperty('--color-amber-600', tokens.hover);
      root.style.setProperty('--color-amber-700', tokens.hover);

      // Update live browser tab favicon and theme-color meta tag
      const tpl = UI_TEMPLATES.find((t) => t.id === uiTemplate) ?? UI_TEMPLATES[0];
      const surface = isDark ? tpl.dark : tpl.light;
      const faviconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (faviconEl) {
        faviconEl.href = buildThemedIconDataUrl(
          tokens.primary,
          surface.bgPanel,
          surface.bgSidebar,
          surface.border
        );
      }
      const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.content = surface.bgApp;
      }
    };

    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, uiTemplate, accentColor, customAccentHex, uiRadius, uiDensity]);
}
