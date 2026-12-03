import { ApiError, INVALID_REFRESH_TOKEN, isApiError } from '@/data/datasource/api-error';
import { withSessionLock } from '@/data/datasource/session-lock';
import { tokenStorage, type ExternalTokenChange } from '@/data/datasource/token-storage';
import type { SessionEndReason } from '@/data/models/session-end-reason';
import type { SessionTokens } from '@/data/models/session-tokens';
import { useSessionStore } from '@/store/use-session-store';

import { authRepository } from './auth-repository';

export const SESSION_EXPIRED_MESSAGE = 'Sessão expirada. Faça login novamente.';

const REJECTED_STATUSES = [400, 401, 422];

let refreshInFlight: Promise<void> | null = null;
// Incrementa quando a sessão termina/é trocada: descarta refresh que voltou tarde
let sessionGeneration = 0;

function sessionExpiredError(): ApiError {
  return new ApiError({ status: 401, code: INVALID_REFRESH_TOKEN, message: SESSION_EXPIRED_MESSAGE });
}

// O servidor recusou este refresh token (rede, timeout, 429 e 5xx são transitórios: mantém o token)
export function isSessionRejected(error: unknown): boolean {
  return isApiError(error) && error.status !== null && REJECTED_STATUSES.includes(error.status);
}

// Encerra só a memória desta aba (a UI troca na hora); não toca no storage nem na rede
function endSessionInMemory(reason: SessionEndReason | null): void {
  sessionGeneration += 1;
  useSessionStore.getState().clearSession(reason);
}

// O servidor recusou a sessão: memória + storage (nunca chamar de dentro do lock)
async function clearLocalSession(reason: SessionEndReason | null = null): Promise<void> {
  endSessionInMemory(reason);
  await tokenStorage.clear();
}

async function startSession(tokens: SessionTokens): Promise<void> {
  // Invalida antes do await: um refresh em andamento da sessão antiga não pode sobrescrever a nova
  sessionGeneration += 1;
  refreshInFlight = null;
  await tokenStorage.saveRefreshToken(tokens.refreshToken);
  useSessionStore.getState().setSession(tokens.accessToken);
}

// Roda inteiro dentro do lock entre abas (não reentrante: nada aqui chama refreshSession/signOut)
async function refreshUnderLock(generation: number): Promise<void> {
  // A sessão terminou enquanto esperava o lock (ex.: logout em outra aba): sem rede
  if (generation !== sessionGeneration) throw sessionExpiredError();
  // Lê o token dentro do lock: outra aba pode tê-lo rotacionado
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) {
    endSessionInMemory(null);
    throw sessionExpiredError();
  }
  try {
    const tokens = await authRepository.refresh(refreshToken);
    if (generation !== sessionGeneration) throw sessionExpiredError();
    // Salva o token rotacionado antes de liberar quem espera
    await tokenStorage.saveRefreshToken(tokens.refreshToken);
    useSessionStore.getState().setSession(tokens.accessToken);
  } catch (error) {
    if (isSessionRejected(error) && generation === sessionGeneration) {
      endSessionInMemory('expired');
      // Só remove se ainda for o token enviado (outra aba pode ter guardado um login novo)
      if ((await tokenStorage.getRefreshToken().catch(() => null)) === refreshToken) await tokenStorage.clear();
    }
    throw error;
  }
}

function runRefresh(): Promise<void> {
  const generation = sessionGeneration;
  return withSessionLock(() => refreshUnderLock(generation));
}

// Single-flight: chamadas simultâneas compartilham o mesmo refresh (reuso revogaria a sessão)
function refreshSession(): Promise<void> {
  if (!refreshInFlight) {
    const promise: Promise<void> = runRefresh().finally(() => {
      if (refreshInFlight === promise) refreshInFlight = null;
    });
    refreshInFlight = promise;
  }
  return refreshInFlight;
}

async function restoreSession(): Promise<void> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) {
    useSessionStore.getState().clearSession();
    return;
  }
  try {
    await refreshSession();
  } catch (error) {
    if (!isSessionRejected(error)) throw error;
  }
}

async function clearStoredToken(): Promise<string | null> {
  const stored = await tokenStorage.getRefreshToken().catch(() => null);
  await tokenStorage.clear().catch(() => undefined);
  return stored;
}

// Memória primeiro (a UI troca na hora); o storage é limpo depois de um refresh de outra aba salvar o token novo.
// O logout no servidor é "melhor esforço": nunca lança.
async function signOut(reason: SessionEndReason | null = null): Promise<void> {
  endSessionInMemory(reason);
  const refreshToken = await withSessionLock(clearStoredToken).catch(clearStoredToken);
  if (refreshToken) await authRepository.logout(refreshToken).catch(() => undefined);
}

// Outra aba mexeu no refresh token (evento "storage")
function handleExternalTokenChange(change: ExternalTokenChange): void {
  const { status } = useSessionStore.getState();
  if (change === 'removed') {
    if (status !== 'unauthenticated') endSessionInMemory(null);
    return;
  }
  if (change === 'added') {
    if (status === 'unknown') return;
    // Nunca misturar duas contas: uma sessão aberta é trocada pela nova
    if (status === 'authenticated') endSessionInMemory(null);
    void restoreSession().catch(() => undefined);
  }
}

function startCrossTabSync(): () => void {
  return tokenStorage.subscribeToExternalChanges(handleExternalTokenChange);
}

export const sessionRepository = {
  startSession,
  refreshSession,
  restoreSession,
  signOut,
  clearLocalSession,
  handleExternalTokenChange,
  startCrossTabSync,
};
