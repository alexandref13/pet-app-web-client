import type { ThemePreference } from '@/data/models/ui-preferences';

// Nome do botão do cabeçalho: carrega a preferência atual. Fica no JS inicial; os textos do diálogo ficam no chunk dele.
export const THEME_BUTTON_LABELS: Record<ThemePreference, string> = {
  system: 'Tema: Sistema',
  light: 'Tema: Claro',
  dark: 'Tema: Escuro',
};
