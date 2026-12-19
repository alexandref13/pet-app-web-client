import { isApiError, type ApiErrorDetail } from '@/data/datasource/api-error';

// Detalhes de campo do 422; [] quando o erro não é um ApiError (rede, bug)
export function getApiErrorDetails(error: unknown): readonly ApiErrorDetail[] {
  return isApiError(error) ? error.details : [];
}

// `details` do corpo como veio (ex.: `details[0].conflict` do 409 PET_SCHEDULE_CONFLICT); undefined fora de ApiError.
// Quem lê valida a forma (falha fechado)
export function getApiErrorRawDetails(error: unknown): unknown {
  return isApiError(error) ? error.rawDetails : undefined;
}
