import { ApiError } from '@/data/datasource/api-error';
import { isClientApiError } from '@/shared/helpers/is-client-api-error';

describe('isClientApiError', () => {
  it.each([400, 403, 409, 422, 429, 499])('e verdadeiro para o status %s', (status) => {
    expect(isClientApiError(new ApiError({ status, code: 'X', message: 'x' }))).toBe(true);
  });

  it.each([
    ['399 (fora de 4xx)', new ApiError({ status: 399, code: 'X', message: 'x' })],
    ['500', new ApiError({ status: 500, code: 'X', message: 'x' })],
    ['503', new ApiError({ status: 503, code: 'X', message: 'x' })],
    ['rede (status null)', new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'x' })],
    ['INVALID_RESPONSE (status null)', new ApiError({ status: null, code: 'INVALID_RESPONSE', message: 'x' })],
    ['Error comum', new Error('x')],
    ['null', null],
  ])('e falso para %s', (_name, error) => {
    expect(isClientApiError(error)).toBe(false);
  });
});
