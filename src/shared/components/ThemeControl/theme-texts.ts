import type { ThemePreference } from '@/data/models/ui-preferences';

export const THEME_DIALOG_TITLE = 'Tema';
export const THEME_LEGEND = 'Tema';
export const THEME_HINT = 'Vale só para este navegador.';
export const THEME_SYSTEM_HINT = 'Sistema segue a configuração do seu aparelho.';
export const THEME_CLOSE_LABEL = 'Fechar';

export const THEME_OPTION_LABELS: Record<ThemePreference, string> = {
  system: 'Sistema',
  light: 'Claro',
  dark: 'Escuro',
};
