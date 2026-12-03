import { ApiError } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';

import { formatRetryAfter, getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';

describe('getErrorMessage', () => {
  it('deve usar a mensagem do backend e cair na generica para outros erros', () => {
    expect(getErrorMessage(new ApiError({ status: 404, code: 'PET_NOT_FOUND', message: 'Pet não encontrado.' }))).toBe(
      'Pet não encontrado.',
    );
    expect(getErrorMessage(new Error('stack trace'))).toBe(UNKNOWN_ERROR_MESSAGE);
  });
});

describe('formatRetryAfter', () => {
  it.each([
    [30, '30 s'],
    [59, '59 s'],
    [60, '1 min'],
    [61, '2 min'],
    [600, '10 min'],
  ])('deve formatar %i segundos como %s', (seconds, expected) => {
    expect(formatRetryAfter(seconds)).toBe(expected);
  });
});

describe('getErrorMessageWithRetry', () => {
  it('deve acrescentar o tempo de espera quando ha Retry-After', () => {
    const error = new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas.', retryAfterSeconds: 600 });

    expect(getErrorMessageWithRetry(error)).toBe('Muitas tentativas. Tente novamente em 10 min.');
  });

  it('deve devolver so a mensagem sem Retry-After', () => {
    const error = new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas.' });

    expect(getErrorMessageWithRetry(error)).toBe('Muitas tentativas.');
  });

  it('deve usar a mensagem generica para erros desconhecidos', () => {
    expect(getErrorMessageWithRetry(new Error('x'))).toBe(UNKNOWN_ERROR_MESSAGE);
  });
});
