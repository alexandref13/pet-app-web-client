import { isApiError } from '@/data/datasource/api-error';

// Códigos do backend usados pelos controllers (reexportados para não importar de data/datasource)
export {
  EMAIL_ALREADY_IN_USE,
  IMAGE_ALREADY_IN_USE,
  IMAGE_MODERATION_UNAVAILABLE,
  IMAGE_NOT_FOUND,
  IMAGE_REJECTED,
  INVALID_CREDENTIALS,
  INVALID_IMAGE,
  INVALID_RESET_TOKEN,
  INVALID_VERIFICATION_CODE,
  MALFORMED_REQUEST,
  VALIDATION_ERROR,
} from '@/data/datasource/api-error';

export function hasApiErrorCode(error: unknown, code: string): boolean {
  return isApiError(error) && error.code === code;
}

export function hasApiErrorStatus(error: unknown, status: number): boolean {
  return isApiError(error) && error.status === status;
}
