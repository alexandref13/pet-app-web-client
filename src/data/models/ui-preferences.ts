// Preferências de interface deste navegador: só o tema. Não vão para a conta nem para a API.
export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];
// O que de fato pinta a tela: "system" é resolvido pela configuração do aparelho
export type ResolvedTheme = 'light' | 'dark';

export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';
