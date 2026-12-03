import { ApiError } from '@/data/datasource/api-error';
import { getApiErrorDetails } from '@/shared/helpers/get-api-error-details';

describe('getApiErrorDetails', () => {
  it('deve devolver os details do ApiError', () => {
    const details = [{ field: 'capacity', message: 'x' }];
    expect(getApiErrorDetails(new ApiError({ status: 422, code: 'VALIDATION_ERROR', message: 'm', details }))).toEqual(details);
  });

  it('deve devolver lista vazia para o que nao e ApiError', () => {
    expect(getApiErrorDetails(new Error('x'))).toEqual([]);
    expect(getApiErrorDetails(undefined)).toEqual([]);
  });
});
