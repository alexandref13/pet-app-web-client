import { useEffect, useSyncExternalStore } from 'react';

import { uiPreferencesRepository } from '@/data/repository/ui-preferences-repository';
import { matchesMediaQuery, subscribeMediaQuery } from '@/shared/utils/media-query';

import { applyTheme, PREFERS_DARK_QUERY, resolveTheme } from './theme-document';

function subscribePrefersDark(onChange: () => void): () => void {
  return subscribeMediaQuery(PREFERS_DARK_QUERY, onChange);
}

function getPrefersDark(): boolean {
  return matchesMediaQuery(PREFERS_DARK_QUERY);
}

// Único dono do tema aplicado ao <html> (App: cobre splash, login e porteiro). A configuração do aparelho é
// escutada sempre, mas só pesa enquanto a preferência é "system" (resolveTheme).
export function useThemeSync(): void {
  const preference = useSyncExternalStore(uiPreferencesRepository.subscribe, uiPreferencesRepository.getTheme);
  const prefersDark = useSyncExternalStore(subscribePrefersDark, getPrefersDark);
  const resolved = resolveTheme(preference, prefersDark);

  useEffect(() => {
    applyTheme(document.documentElement, resolved);
  }, [resolved]);
}
