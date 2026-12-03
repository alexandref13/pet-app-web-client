import { ApiError } from '@/data/datasource/api-error';
import {
  getRejectedImageMessage,
  IMAGE_REJECTED_MESSAGE,
  isImageCheckUnavailableError,
  isRejectedImageError,
} from '@/shared/helpers/is-rejected-image-error';

function apiError(status: number, code: string, details: { field: string; message: string }[] = []): ApiError {
  return new ApiError({ status, code, message: 'x', details });
}

describe('isRejectedImageError', () => {
  it.each([
    [413, 'IMAGE_TOO_LARGE'],
    [413, 'CONTENT_TOO_LARGE'],
    [415, 'UNSUPPORTED_IMAGE_TYPE'],
    [422, 'INVALID_IMAGE'],
    [422, 'IMAGE_REJECTED'],
  ])('deve reconhecer %i %s', (status, code) => {
    expect(isRejectedImageError(apiError(status, code))).toBe(true);
  });

  it('deve reconhecer 422 VALIDATION_ERROR no campo file', () => {
    expect(isRejectedImageError(apiError(422, 'VALIDATION_ERROR', [{ field: 'file', message: 'x' }]))).toBe(true);
  });

  it.each([
    apiError(422, 'VALIDATION_ERROR', [{ field: 'name', message: 'x' }]),
    apiError(429, 'RATE_LIMITED'),
    apiError(507, 'STORAGE_QUOTA_EXCEEDED'),
    apiError(500, 'INTERNAL_ERROR'),
    apiError(503, 'IMAGE_MODERATION_UNAVAILABLE'),
    new Error('x'),
  ])('nao deve reconhecer %#', (error) => {
    expect(isRejectedImageError(error)).toBe(false);
  });
});

describe('getRejectedImageMessage', () => {
  it('deve preferir o detalhe do campo file', () => {
    const error = new ApiError({ status: 422, code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details: [{ field: 'file', message: 'Envie uma imagem.' }] });

    expect(getRejectedImageMessage(error)).toBe('Envie uma imagem.');
  });

  it('deve usar a mensagem geral sem detalhe de file, e a generica para erro desconhecido', () => {
    expect(getRejectedImageMessage(new ApiError({ status: 415, code: 'X', message: 'Formato não suportado.' }))).toBe('Formato não suportado.');
    expect(getRejectedImageMessage(new Error('x'))).toBe('Ocorreu um erro inesperado. Tente novamente mais tarde.');
  });
});

describe('IMAGE_REJECTED e verificação indisponível', () => {
  it('deve usar a mensagem fixa para IMAGE_REJECTED, ignorando detalhes do servidor', () => {
    const error = new ApiError({ status: 422, code: 'IMAGE_REJECTED', message: 'outra', details: [{ field: 'file', message: 'motivo' }] });

    expect(getRejectedImageMessage(error)).toBe(IMAGE_REJECTED_MESSAGE);
  });

  it('deve reconhecer só o 503 IMAGE_MODERATION_UNAVAILABLE', () => {
    expect(isImageCheckUnavailableError(apiError(503, 'IMAGE_MODERATION_UNAVAILABLE'))).toBe(true);
    expect(isImageCheckUnavailableError(apiError(503, 'SERVICE_UNAVAILABLE'))).toBe(false);
    expect(isImageCheckUnavailableError(apiError(422, 'IMAGE_REJECTED'))).toBe(false);
  });
});
