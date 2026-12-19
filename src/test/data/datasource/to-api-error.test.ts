import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { ApiError, NETWORK_ERROR, TIMEOUT, UNKNOWN_ERROR } from '@/data/datasource/api-error';
import { NETWORK_ERROR_MESSAGE, TIMEOUT_MESSAGE, UNKNOWN_ERROR_MESSAGE, toApiError } from '@/data/datasource/to-api-error';

const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

function responseError(status: number, data: unknown, headers: Record<string, string> = {}): AxiosError {
  const response = { status, statusText: '', headers, data, config } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, {}, response);
}

describe('toApiError', () => {
  it('deve converter 422 com details e trace_id', () => {
    const error = toApiError(
      responseError(422, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Alguns campos estão inválidos.',
          details: [
            { field: 'address.zip_code', message: 'Informe o CEP.' },
            { field: 'email', message: 'Informe um e-mail válido.' },
          ],
          trace_id: 'abc12345',
        },
      }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.message).toBe('Alguns campos estão inválidos.');
    expect(error.details).toEqual([
      { field: 'address.zip_code', message: 'Informe o CEP.' },
      { field: 'email', message: 'Informe um e-mail válido.' },
    ]);
    expect(error.traceId).toBe('abc12345');
  });

  it('guarda o details cru em rawDetails (campos alem de field/message, ex.: conflict do 409)', () => {
    const rawDetails = [
      { field: 'starts_at', message: 'Ocupado.', conflict: { appointment_id: 'a1', store: { name: 'Loja' } } },
      'sem formato',
    ];
    const error = toApiError(responseError(409, { error: { code: 'PET_SCHEDULE_CONFLICT', message: 'Ocupado.', details: rawDetails } }));

    expect(error.rawDetails).toEqual(rawDetails);
    expect(error.details).toEqual([{ field: 'starts_at', message: 'Ocupado.' }]);
    expect(toApiError(responseError(500, { error: { code: 'X', message: 'Falhou.' } })).rawDetails).toBeUndefined();
  });

  it('deve converter 401 sem details', () => {
    const error = toApiError(
      responseError(401, {
        error: { code: 'UNAUTHORIZED', message: 'Sessão inválida ou expirada. Faça login novamente.', details: [] },
      }),
    );

    expect(error.status).toBe(401);
    expect(error.code).toBe('UNAUTHORIZED');
    expect(error.details).toEqual([]);
  });

  it('deve ler o Retry-After do 429', () => {
    const error = toApiError(
      responseError(
        429,
        { error: { code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas. Aguarde um pouco e tente novamente.' } },
        { 'retry-after': '898' },
      ),
    );

    expect(error.code).toBe('TOO_MANY_REQUESTS');
    expect(error.retryAfterSeconds).toBe(898);
  });

  it('deve usar HTTP_<status> quando a resposta nao tem o corpo padrao', () => {
    const error = toApiError(responseError(503, { status: 'DOWN' }));

    expect(error.status).toBe(503);
    expect(error.code).toBe('HTTP_503');
    expect(error.message).toBe(UNKNOWN_ERROR_MESSAGE);
  });

  it('deve ignorar details malformados', () => {
    const error = toApiError(
      responseError(422, { error: { code: 'VALIDATION_ERROR', message: 'x', details: [{ field: 1 }, 'a', null] } }),
    );

    expect(error.details).toEqual([]);
  });

  it('deve identificar erro de rede sem resposta', () => {
    const error = toApiError(new AxiosError('Network Error', 'ERR_NETWORK', config, {}));

    expect(error.status).toBeNull();
    expect(error.code).toBe(NETWORK_ERROR);
    expect(error.message).toBe(NETWORK_ERROR_MESSAGE);
  });

  it('deve identificar timeout', () => {
    const error = toApiError(new AxiosError('timeout', 'ECONNABORTED', config, {}));

    expect(error.code).toBe(TIMEOUT);
    expect(error.message).toBe(TIMEOUT_MESSAGE);
  });

  it('deve tratar erro desconhecido e manter ApiError existente', () => {
    const existing = new ApiError({ status: 400, code: 'X', message: 'y' });

    expect(toApiError(new Error('boom')).code).toBe(UNKNOWN_ERROR);
    expect(toApiError(existing)).toBe(existing);
  });
});
