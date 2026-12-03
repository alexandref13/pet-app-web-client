import { isApiError } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';

// A mensagem do backend já vem em português e pronta para o usuário
export function getErrorMessage(error: unknown): string {
  return isApiError(error) ? error.message : UNKNOWN_ERROR_MESSAGE;
}

const SECONDS_PER_MINUTE = 60;

export function formatRetryAfter(seconds: number): string {
  return seconds < SECONDS_PER_MINUTE ? `${seconds} s` : `${Math.ceil(seconds / SECONDS_PER_MINUTE)} min`;
}

// Segundos do Retry-After (429), quando o backend informar
export function getRetryAfterSeconds(error: unknown): number | undefined {
  return isApiError(error) ? error.retryAfterSeconds : undefined;
}

// Mensagem do backend + quanto esperar quando houver Retry-After (429)
export function getErrorMessageWithRetry(error: unknown): string {
  const message = getErrorMessage(error);
  if (isApiError(error) && error.retryAfterSeconds) {
    return `${message} Tente novamente em ${formatRetryAfter(error.retryAfterSeconds)}.`;
  }
  return message;
}
