import { isApiError } from '@/data/datasource/api-error';

// Códigos do backend usados pelos controllers (reexportados para não importar de data/datasource)
export {
  ACCOUNT_REQUIREMENTS_NOT_MET,
  ADDRESS_LIMIT_REACHED,
  ADDRESS_NOT_FOUND,
  APPOINTMENT_NOT_CANCELLABLE,
  APPOINTMENT_NOT_FOUND,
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
  NETWORK_ERROR,
  PET_HAS_APPOINTMENTS,
  PET_NOT_FOUND,
  PET_SCHEDULE_CONFLICT,
  PET_SIZE_NOT_ACCEPTED,
  PROFESSIONAL_NOT_FOUND,
  SERVICE_NOT_FOUND,
  SLOT_UNAVAILABLE,
  STORE_NOT_FOUND,
  TIMEOUT,
  VALIDATION_ERROR,
} from '@/data/datasource/api-error';

export function hasApiErrorCode(error: unknown, code: string): boolean {
  return isApiError(error) && error.code === code;
}

export function hasApiErrorStatus(error: unknown, status: number): boolean {
  return isApiError(error) && error.status === status;
}

// 422 com erro num campo específico (ex.: reset_token, campo que não existe no formulário)
export function hasApiErrorField(error: unknown, field: string): boolean {
  return isApiError(error) && error.details.some((detail) => detail.field === field);
}
