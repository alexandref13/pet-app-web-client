// Preferência de tema: por navegador (não por conta), compartilhada entre abas.
// Texto puro; localStorage indisponível (modo privado) não derruba nada.
// THEME_KEY também está no script do index.html (o teste theme-init-script amarra os dois).
export const THEME_KEY = 'petapp.theme';

export type UiPreferenceKey = typeof THEME_KEY;

export const uiPreferencesStorage = {
  read(key: UiPreferenceKey): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key: UiPreferenceKey, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // sem armazenamento: a preferência vale até recarregar
    }
  },
  // O evento "storage" só chega nas OUTRAS abas; key null = localStorage.clear()
  subscribe(listener: () => void): () => void {
    const handle = (event: StorageEvent): void => {
      if (event.key === null || event.key === THEME_KEY) listener();
    };
    window.addEventListener('storage', handle);
    return () => window.removeEventListener('storage', handle);
  },
};
