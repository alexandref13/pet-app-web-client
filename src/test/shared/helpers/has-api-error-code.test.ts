import { ApiError } from '@/data/datasource/api-error';
import { hasApiErrorCode, hasApiErrorStatus, INVALID_CREDENTIALS } from '@/shared/helpers/has-api-error-code';

describe('hasApiErrorCode', () => {
  it('deve comparar o codigo de um ApiError', () => {
    const error = new ApiError({ status: 401, code: INVALID_CREDENTIALS, message: 'x' });

    expect(hasApiErrorCode(error, INVALID_CREDENTIALS)).toBe(true);
    expect(hasApiErrorCode(error, 'OUTRO')).toBe(false);
  });

  it('deve ser falso para o que nao e ApiError', () => {
    expect(hasApiErrorCode(new Error('x'), INVALID_CREDENTIALS)).toBe(false);
  });
});

describe('hasApiErrorStatus', () => {
  it('deve comparar o status de um ApiError', () => {
    const error = new ApiError({ status: 404, code: 'X', message: 'x' });

    expect(hasApiErrorStatus(error, 404)).toBe(true);
    expect(hasApiErrorStatus(error, 500)).toBe(false);
    expect(hasApiErrorStatus(new Error('x'), 404)).toBe(false);
  });
});
