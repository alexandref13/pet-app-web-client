import { THEME_KEY, uiPreferencesStorage } from '../datasource/ui-preferences-storage';
import { DEFAULT_THEME_PREFERENCE, THEME_PREFERENCES, type ThemePreference } from '../models/ui-preferences';

// Valor ausente ou inválido volta ao padrão
export function toThemePreference(raw: string | null): ThemePreference {
  return THEME_PREFERENCES.find((option) => option === raw) ?? DEFAULT_THEME_PREFERENCE;
}

const localListeners = new Set<() => void>();

function notify(): void {
  localListeners.forEach((listener) => listener());
}

// O valor é um texto curto: o snapshot do useSyncExternalStore é estável sem cache
export const uiPreferencesRepository = {
  getTheme: (): ThemePreference => toThemePreference(uiPreferencesStorage.read(THEME_KEY)),

  // Grava na hora (sem "Salvar") e avisa esta aba; as outras recebem o evento "storage"
  saveTheme(preference: ThemePreference): void {
    uiPreferencesStorage.write(THEME_KEY, preference);
    notify();
  },

  subscribe(listener: () => void): () => void {
    localListeners.add(listener);
    const unsubscribeStorage = uiPreferencesStorage.subscribe(listener);
    return () => {
      localListeners.delete(listener);
      unsubscribeStorage();
    };
  },
};
