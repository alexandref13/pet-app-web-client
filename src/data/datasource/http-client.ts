import { isAxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { ApiError, SESSION_REQUIRED, UNAUTHORIZED } from './api-error';
import { createApiClient } from './create-api-client';
import { isPublicRoute } from './public-routes';
import { getSessionBridge } from './session-bridge';
import { toApiError } from './to-api-error';

declare module 'axios' {
  interface AxiosRequestConfig {
    // Marca a repetição após o refresh: no máximo uma por requisição
    isAuthRetry?: boolean;
  }
}

const BEARER_PREFIX = 'Bearer ';
export const SESSION_REQUIRED_MESSAGE = 'Entre na sua conta para continuar.';

// Instância única do Axios. Só arquivos de datasource/ importam este cliente.
export const httpClient = createApiClient();

httpClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (isPublicRoute(config.method, config.url)) {
    config.headers.delete('Authorization');
    return config;
  }
  const bridge = getSessionBridge();
  // Rede de segurança do visitante: rota protegida sem sessão não sai do navegador. status null → o interceptor de
  // resposta não renova nem repete; chegar aqui é bug (a tela deveria ter pedido o login antes)
  if (bridge?.hasSession?.() === false) {
    throw new ApiError({ status: null, code: SESSION_REQUIRED, message: SESSION_REQUIRED_MESSAGE });
  }
  const accessToken = bridge?.getAccessToken();
  if (accessToken) config.headers.set('Authorization', `${BEARER_PREFIX}${accessToken}`);
  return config;
});

function readSentToken(config: InternalAxiosRequestConfig): string | null {
  const header = config.headers?.get('Authorization');
  return typeof header === 'string' && header.startsWith(BEARER_PREFIX) ? header.slice(BEARER_PREFIX.length) : null;
}

// Falha da ponte (ex.: SecureStore) também sai como ApiError
async function runBridge(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (error) {
    throw toApiError(error);
  }
}

// Um único handler (mantém error.config): 401 → refresh → repete uma vez; sempre rejeita ApiError
httpClient.interceptors.response.use(
  (response) => response,
  async (error: unknown): Promise<AxiosResponse> => {
    const apiError = toApiError(error);
    const config = isAxiosError(error) ? error.config : undefined;
    const bridge = getSessionBridge();
    const shouldRefresh =
      apiError.status === 401 &&
      apiError.code === UNAUTHORIZED &&
      config !== undefined &&
      bridge !== null &&
      !isPublicRoute(config.method, config.url);
    if (!shouldRefresh) throw apiError;

    if (config.isAuthRetry) {
      await runBridge(() => bridge.clearSession());
      throw apiError;
    }
    const current = bridge.getAccessToken();
    // Se outro 401 já renovou o token, só repete com o novo
    if (!current || current === readSentToken(config)) await runBridge(() => bridge.refreshSession());
    return httpClient.request({ ...config, isAuthRetry: true });
  },
);
