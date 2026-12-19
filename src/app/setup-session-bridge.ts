import { registerSessionBridge } from '@/data/datasource/session-bridge';
import { sessionRepository } from '@/data/repository/session-repository';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

let isSetUp = false;

// Liga o http-client à sessão (Bearer + refresh no 401); idempotente
export function setupSessionBridge(): void {
  if (isSetUp) return;
  isSetUp = true;
  registerSessionBridge({
    getAccessToken: () => useSessionStore.getState().accessToken,
    refreshSession: sessionRepository.refreshSession,
    clearSession: () => sessionRepository.clearLocalSession('expired'),
    hasSession: () => selectIsAuthenticated(useSessionStore.getState()),
  });
}
