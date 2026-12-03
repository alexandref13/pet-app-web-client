import { isApiError } from '@/data/datasource/api-error';

// 4xx de um ApiError (o servidor recusou: nada foi gravado); rede, timeout e 5xx têm resultado desconhecido.
// Arquivo folha próprio (B4): só chunk lazy usa; em has-api-error-code.ts ficaria na entrada (+81 B)
export function isClientApiError(error: unknown): boolean {
  return isApiError(error) && error.status !== null && error.status >= 400 && error.status < 500;
}
