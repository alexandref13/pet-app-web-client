import { isApiError, type ApiErrorDetail } from '@/data/datasource/api-error';

// Detalhes de campo do 422; [] quando o erro não é um ApiError (rede, bug)
export function getApiErrorDetails(error: unknown): readonly ApiErrorDetail[] {
  return isApiError(error) ? error.details : [];
}
