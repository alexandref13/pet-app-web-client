export type ApiErrorDetail = {
  field: string;
  message: string;
};

// Códigos locais (sem resposta do backend); os demais vêm do corpo de erro do backend
export const NETWORK_ERROR = 'NETWORK_ERROR';
export const TIMEOUT = 'TIMEOUT';
export const UNKNOWN_ERROR = 'UNKNOWN_ERROR';
// Visitante (sem sessão) chamando rota protegida: barrado no aparelho, sem ir à rede (WC-016)
export const SESSION_REQUIRED = 'SESSION_REQUIRED';
// Resposta do backend fora do contrato conhecido (ex.: enum novo)
export const INVALID_RESPONSE = 'INVALID_RESPONSE';

type ApiErrorParams = {
  status: number | null;
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  // `details` do corpo como veio (itens com campos além de field/message, ex.: o `conflict` do 409)
  rawDetails?: unknown;
  traceId?: string;
  retryAfterSeconds?: number;
};

// Único tipo de erro que sai do datasource (contrato: ../backend/docs/api/errors.md)
export class ApiError extends Error {
  readonly status: number | null;
  readonly code: string;
  readonly details: ApiErrorDetail[];
  readonly rawDetails: unknown;
  readonly traceId?: string;
  readonly retryAfterSeconds?: number;

  constructor({ status, code, message, details = [], rawDetails, traceId, retryAfterSeconds }: ApiErrorParams) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.rawDetails = rawDetails;
    this.traceId = traceId;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

// Códigos do backend (../backend/docs/api/); novos códigos entram com a task que os usa
export const UNAUTHORIZED = 'UNAUTHORIZED';
export const INVALID_REFRESH_TOKEN = 'INVALID_REFRESH_TOKEN';
export const INVALID_CREDENTIALS = 'INVALID_CREDENTIALS';
export const VALIDATION_ERROR = 'VALIDATION_ERROR';
export const MALFORMED_REQUEST = 'MALFORMED_REQUEST';
// Conta (auth.md): código de verificação/redefinição e e-mail já usado
export const INVALID_VERIFICATION_CODE = 'INVALID_VERIFICATION_CODE';
export const INVALID_RESET_TOKEN = 'INVALID_RESET_TOKEN';
export const EMAIL_ALREADY_IN_USE = 'EMAIL_ALREADY_IN_USE';
// Imagens (images.md, API-035)
export const INVALID_IMAGE = 'INVALID_IMAGE';
export const IMAGE_NOT_FOUND = 'IMAGE_NOT_FOUND';
export const IMAGE_ALREADY_IN_USE = 'IMAGE_ALREADY_IN_USE';
export const IMAGE_REJECTED = 'IMAGE_REJECTED';
export const IMAGE_MODERATION_UNAVAILABLE = 'IMAGE_MODERATION_UNAVAILABLE';
// Pets (pets.md)
export const PET_NOT_FOUND = 'PET_NOT_FOUND';
export const PET_HAS_APPOINTMENTS = 'PET_HAS_APPOINTMENTS';
// Endereços (addresses.md)
export const ADDRESS_NOT_FOUND = 'ADDRESS_NOT_FOUND';
export const ADDRESS_LIMIT_REACHED = 'ADDRESS_LIMIT_REACHED';
// Lojas (stores.md, services.md)
export const STORE_NOT_FOUND = 'STORE_NOT_FOUND';
export const SERVICE_NOT_FOUND = 'SERVICE_NOT_FOUND';
// Profissionais (professionals.md, API-023): escolhido inativo, de outra loja ou loja com o modo desligado
export const PROFESSIONAL_NOT_FOUND = 'PROFESSIONAL_NOT_FOUND';
// Pendências da conta antes de agendar (errors.md#account-requirements-api-015): 403 com todos os itens em details
export const ACCOUNT_REQUIREMENTS_NOT_MET = 'ACCOUNT_REQUIREMENTS_NOT_MET';
// Agendamento (appointments.md): horário tomado, pet já ocupado, porte recusado, agendamento inexistente ou que não
// pode mais ser cancelado
export const SLOT_UNAVAILABLE = 'SLOT_UNAVAILABLE';
export const PET_SCHEDULE_CONFLICT = 'PET_SCHEDULE_CONFLICT';
export const PET_SIZE_NOT_ACCEPTED = 'PET_SIZE_NOT_ACCEPTED';
export const APPOINTMENT_NOT_FOUND = 'APPOINTMENT_NOT_FOUND';
export const APPOINTMENT_NOT_CANCELLABLE = 'APPOINTMENT_NOT_CANCELLABLE';
