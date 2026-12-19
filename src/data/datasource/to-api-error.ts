import { isAxiosError } from 'axios';

import { ApiError, NETWORK_ERROR, TIMEOUT, UNKNOWN_ERROR, type ApiErrorDetail } from './api-error';

export const NETWORK_ERROR_MESSAGE = 'Sem conexão. Verifique sua internet e tente novamente.';
export const TIMEOUT_MESSAGE = 'O servidor demorou para responder. Tente novamente.';
export const UNKNOWN_ERROR_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente mais tarde.';

// Formato do corpo de erro do backend: { error: { code, message, details[], trace_id } }
type BackendErrorBody = {
  error?: {
    code?: unknown;
    message?: unknown;
    details?: unknown;
    trace_id?: unknown;
  };
};

const TIMEOUT_CODES = new Set(['ECONNABORTED', 'ETIMEDOUT']);

function parseDetails(value: unknown): ApiErrorDetail[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (item && typeof item.field === 'string' && typeof item.message === 'string') {
      return [{ field: item.field, message: item.message }];
    }
    return [];
  });
}

function parseRetryAfter(value: unknown): number | undefined {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

// Converte qualquer falha do Axios (ou desconhecida) em ApiError
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!isAxiosError(error)) {
    return new ApiError({ status: null, code: UNKNOWN_ERROR, message: UNKNOWN_ERROR_MESSAGE });
  }
  if (!error.response) {
    const isTimeout = TIMEOUT_CODES.has(error.code ?? '');
    return new ApiError({
      status: null,
      code: isTimeout ? TIMEOUT : NETWORK_ERROR,
      message: isTimeout ? TIMEOUT_MESSAGE : NETWORK_ERROR_MESSAGE,
    });
  }
  const { status, headers, data } = error.response;
  const body = (data as BackendErrorBody | undefined)?.error;
  return new ApiError({
    status,
    code: typeof body?.code === 'string' ? body.code : `HTTP_${status}`,
    message: typeof body?.message === 'string' ? body.message : UNKNOWN_ERROR_MESSAGE,
    details: parseDetails(body?.details),
    rawDetails: body?.details,
    traceId: typeof body?.trace_id === 'string' ? body.trace_id : undefined,
    retryAfterSeconds: parseRetryAfter(headers?.['retry-after']),
  });
}
