import { isApiError } from '@/data/datasource/api-error';

// Falha inesperada = vale um evento no monitoramento. 4xx são estados tratados pela UI: nunca.
export function isReportableError(error: unknown): boolean {
  if (!isApiError(error)) return true; // bug de código, mapper, chunk…
  if (error.status === null) return true; // NETWORK_ERROR, TIMEOUT, INVALID_RESPONSE, UNKNOWN_ERROR
  return error.status >= 500; // 5xx (inclui 502 do proxy e 503 com Retry-After)
}
