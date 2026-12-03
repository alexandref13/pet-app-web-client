import type { ResolvedTheme, ThemePreference } from '@/data/models/ui-preferences';

export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

// "system" segue o aparelho; "light"/"dark" ignoram a configuração dele
export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return prefersDark ? 'dark' : 'light';
  return preference;
}

// Mesmo efeito do script do index.html (que roda antes da primeira pintura)
export function applyTheme(root: HTMLElement, theme: ResolvedTheme): void {
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;
}
