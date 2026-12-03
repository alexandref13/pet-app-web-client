// No navegador não há armazenamento seguro: o refresh token fica no localStorage (ADR 2026-11-25 em docs/arquitetura.md).
// O access token vive apenas em memória (store de sessão). Interface assíncrona igual à do mobile.
export const REFRESH_TOKEN_KEY = 'petapp.refresh_token';

// O que outra aba fez com o refresh token: login (added), logout/recusa (removed) ou rotação (rotated)
export type ExternalTokenChange = 'added' | 'removed' | 'rotated';

function toExternalChange(event: StorageEvent): ExternalTokenChange | null {
  if (event.storageArea !== localStorage) return null;
  if (event.key === null) return localStorage.getItem(REFRESH_TOKEN_KEY) === null ? 'removed' : null;
  if (event.key !== REFRESH_TOKEN_KEY) return null;
  if (event.newValue === null) return 'removed';
  if (event.oldValue === null) return 'added';
  return event.oldValue === event.newValue ? null : 'rotated';
}

export const tokenStorage = {
  getRefreshToken: async (): Promise<string | null> => localStorage.getItem(REFRESH_TOKEN_KEY),
  saveRefreshToken: async (token: string): Promise<void> => localStorage.setItem(REFRESH_TOKEN_KEY, token),
  clear: async (): Promise<void> => localStorage.removeItem(REFRESH_TOKEN_KEY),
  // O evento "storage" só dispara nas OUTRAS abas do mesmo domínio; retorna a função de cancelar
  subscribeToExternalChanges(listener: (change: ExternalTokenChange) => void): () => void {
    const onStorage = (event: StorageEvent) => {
      const change = toExternalChange(event);
      if (change) listener(change);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  },
};
