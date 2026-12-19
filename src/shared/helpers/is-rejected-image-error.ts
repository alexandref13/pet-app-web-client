import { isApiError } from '@/data/datasource/api-error';
import { isImageUploadFailure } from '@/data/repository/images-repository';

import { getErrorMessage } from './get-error-message';
import {
  hasApiErrorCode,
  IMAGE_MODERATION_UNAVAILABLE,
  IMAGE_REJECTED,
  INVALID_IMAGE,
  VALIDATION_ERROR,
} from './has-api-error-code';

const PAYLOAD_TOO_LARGE = 413;
const UNSUPPORTED_MEDIA_TYPE = 415;

export const IMAGE_REJECTED_MESSAGE = 'Esta imagem não pode ser usada. Escolha outra foto.';
export const IMAGE_MODERATION_UNAVAILABLE_MESSAGE = 'Não conseguimos verificar a imagem agora. Tente de novo em instantes.';

// O upload recusou o arquivo em si (tamanho, formato ou conteúdo): outra imagem ou salvar sem foto resolve
export function isRejectedImageError(error: unknown): boolean {
  if (!isApiError(error)) return false;
  if (error.status === PAYLOAD_TOO_LARGE || error.status === UNSUPPORTED_MEDIA_TYPE) return true;
  if (hasApiErrorCode(error, INVALID_IMAGE) || hasApiErrorCode(error, IMAGE_REJECTED)) return true;
  return hasApiErrorCode(error, VALIDATION_ERROR) && error.details.some((detail) => detail.field === 'file');
}

// Mensagem do upload recusado: prefere o detalhe do campo "file" (422) à mensagem geral
export function getRejectedImageMessage(error: unknown): string {
  // O motivo nunca é exposto (conteúdo ou texto): mensagem única, sem tentar de novo
  if (hasApiErrorCode(error, IMAGE_REJECTED)) return IMAGE_REJECTED_MESSAGE;
  if (isApiError(error)) {
    const detail = error.details.find((item) => item.field === 'file');
    if (detail) return detail.message;
  }
  return getErrorMessage(error);
}

// 503 da verificação da foto: o arquivo é válido, tentar salvar de novo com o mesmo arquivo pode funcionar
export function isImageCheckUnavailableError(error: unknown): boolean {
  return hasApiErrorCode(error, IMAGE_MODERATION_UNAVAILABLE);
}

const TOO_MANY_REQUESTS = 429;
const INSUFFICIENT_STORAGE = 507;

// O envio da foto (POST /images) parou por limite: muitas fotos seguidas (429, com Retry-After) ou espaço de fotos
// esgotado (507). O arquivo é válido: a mensagem do servidor vai para o campo da foto e o rascunho fica.
export function isPhotoUploadLimitError(error: unknown): boolean {
  if (!isApiError(error) || !isImageUploadFailure(error)) return false;
  return error.status === TOO_MANY_REQUESTS || error.status === INSUFFICIENT_STORAGE;
}
