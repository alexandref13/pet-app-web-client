import { ApiError, TIMEOUT } from './api-error';
import { TIMEOUT_MESSAGE } from './to-api-error';

export const SESSION_LOCK_NAME = 'petapp.session';
// Maior que o timeout HTTP (15 s) de um refresh em andamento em outra aba
export const SESSION_LOCK_TIMEOUT_MS = 20_000;

/**
 * Exclusão mútua entre abas (Web Locks API) para a rotação do refresh token.
 * Os locks não são reentrantes: nunca chame withSessionLock de dentro de `task`.
 * Sem navigator.locks (navegador antigo, jsdom) roda direto, sem exclusão entre abas.
 */
export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks?.request) return task();
  try {
    return await locks.request(
      SESSION_LOCK_NAME,
      { mode: 'exclusive', signal: AbortSignal.timeout(SESSION_LOCK_TIMEOUT_MS) },
      () => task(),
    );
  } catch (error) {
    // Timeout ao esperar o lock = falha transitória (o token é mantido)
    if (error instanceof DOMException && (error.name === 'TimeoutError' || error.name === 'AbortError')) {
      throw new ApiError({ status: null, code: TIMEOUT, message: TIMEOUT_MESSAGE });
    }
    throw error;
  }
}
