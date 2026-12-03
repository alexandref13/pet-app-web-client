import { useSyncExternalStore } from 'react';

import type { ThemePreference } from '@/data/models/ui-preferences';
import { uiPreferencesRepository } from '@/data/repository/ui-preferences-repository';

export type UiPreferences = {
  theme: { preference: ThemePreference; onChange: (preference: ThemePreference) => void };
};

// Preferências deste navegador (tema): só lê e grava; quem aplica o tema é o useThemeSync
export function useUiPreferences(): UiPreferences {
  const theme = useSyncExternalStore(uiPreferencesRepository.subscribe, uiPreferencesRepository.getTheme);
  return { theme: { preference: theme, onChange: uiPreferencesRepository.saveTheme } };
}
