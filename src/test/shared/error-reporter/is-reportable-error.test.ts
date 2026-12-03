import { ApiError } from '@/data/datasource/api-error';
import { isReportableError } from '@/shared/error-reporter/is-reportable-error';

const api = (status: number | null, code: string) => new ApiError({ status, code, message: 'x' });

describe('isReportableError', () => {
  it.each([
    ['Error comum', new Error('x')],
    ['TypeError', new TypeError('x')],
    ['valor que não é Error', 'falhou'],
    ['NETWORK_ERROR', api(null, 'NETWORK_ERROR')],
    ['TIMEOUT', api(null, 'TIMEOUT')],
    ['INVALID_RESPONSE', api(null, 'INVALID_RESPONSE')],
    ['UNKNOWN_ERROR', api(null, 'UNKNOWN_ERROR')],
    ['500', api(500, 'INTERNAL_ERROR')],
    ['502', api(502, 'BAD_GATEWAY')],
    ['503', api(503, 'UNAVAILABLE')],
  ])('deve reportar %s', (_name, error) => {
    expect(isReportableError(error)).toBe(true);
  });

  it.each([
    ['400', api(400, 'MALFORMED_REQUEST')],
    ['401', api(401, 'UNAUTHORIZED')],
    ['403 FORBIDDEN', api(403, 'FORBIDDEN')],
    ['403 MERCHANT_PERMISSION_REQUIRED', api(403, 'MERCHANT_PERMISSION_REQUIRED')],
    ['403 MERCHANT_ADMIN_REQUIRED', api(403, 'MERCHANT_ADMIN_REQUIRED')],
    ['404', api(404, 'PRODUCT_NOT_FOUND')],
    ['409', api(409, 'EMAIL_ALREADY_IN_USE')],
    ['422', api(422, 'VALIDATION_ERROR')],
    ['429', api(429, 'RATE_LIMITED')],
  ])('nao deve reportar %s', (_name, error) => {
    expect(isReportableError(error)).toBe(false);
  });
});
