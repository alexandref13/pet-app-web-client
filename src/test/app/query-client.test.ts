import { ApiError, NETWORK_ERROR, TIMEOUT } from '@/data/datasource/api-error';

import { createQueryClient, shouldRetry } from '@/app/query-client';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';

describe('shouldRetry', () => {
  it('deve repetir apenas falhas de rede ou timeout, no maximo 2 vezes', () => {
    const network = new ApiError({ status: null, code: NETWORK_ERROR, message: 'x' });
    const timeout = new ApiError({ status: null, code: TIMEOUT, message: 'x' });
    const notFound = new ApiError({ status: 404, code: 'PET_NOT_FOUND', message: 'x' });

    expect(shouldRetry(0, network)).toBe(true);
    expect(shouldRetry(1, timeout)).toBe(true);
    expect(shouldRetry(2, network)).toBe(false);
    expect(shouldRetry(0, notFound)).toBe(false);
    expect(shouldRetry(0, new Error('x'))).toBe(false);
  });
});

describe('createQueryClient (padroes globais, WEB-014)', () => {
  it('AC10: staleTime padrao e FRESHNESS.live e mutations nunca repetem', () => {
    const defaults = createQueryClient().getDefaultOptions();

    expect(defaults.queries?.staleTime).toBe(FRESHNESS.live);
    expect(FRESHNESS.live).toBe(30_000);
    expect(defaults.queries?.retry).toBe(shouldRetry);
    expect(defaults.mutations?.retry).toBe(false);
  });

  it.each([
    ['404', 404, 'NOT_FOUND', false],
    ['429', 429, 'RATE_LIMITED', false],
    ['500', 500, 'INTERNAL_ERROR', false],
    ['INVALID_RESPONSE', null, 'INVALID_RESPONSE', false],
    ['NETWORK_ERROR', null, NETWORK_ERROR, true],
    ['TIMEOUT', null, TIMEOUT, true],
  ])('AC10: shouldRetry(%s) so repete rede/timeout, ate 2 vezes', (_name, status, code, retries) => {
    const error = new ApiError({ status, code, message: 'x' });

    expect(shouldRetry(0, error)).toBe(retries);
    expect(shouldRetry(1, error)).toBe(retries);
    expect(shouldRetry(2, error)).toBe(false);
  });

  it('as presets nomeadas: /me e catalogo valem 5 min, config lida uma vez e leitura local sempre refaz', () => {
    expect(FRESHNESS.identity).toBe(5 * 60_000);
    expect(FRESHNESS.catalog).toBe(5 * 60_000);
    expect(FRESHNESS.once).toBe('static');
    expect(FRESHNESS.local).toBe(0);
  });
});

describe('createQueryClient (monitoramento de erros)', () => {
  let fake: FakeReporter;
  beforeEach(() => {
    fake = installFakeReporter();
  });
  afterEach(() => fake.restore());

  const apiError = (status: number | null, code: string) => new ApiError({ status, code, message: 'x' });
  const runMutation = (client: ReturnType<typeof createQueryClient>, error: unknown, variables?: unknown) =>
    client
      .getMutationCache()
      .build(client, { mutationFn: () => Promise.reject(error) })
      .execute(variables)
      .catch(() => undefined);

  it.each([500, 502, 503])('AC9: query com ApiError %i gera um report com queryRoot', async (status) => {
    const error = apiError(status, 'INTERNAL_ERROR');

    await createQueryClient()
      .fetchQuery({ queryKey: ['products', { q: 'maria' }], queryFn: () => Promise.reject(error), retry: false })
      .catch(() => undefined);

    expect(fake.captures).toEqual([{ error, context: { source: 'query', queryRoot: 'products' } }]);
  });

  it('AC9: falha de rede e repetida duas vezes e gera um unico report', async () => {
    const queryFn = vi.fn().mockRejectedValue(apiError(null, 'NETWORK_ERROR'));

    await createQueryClient()
      .fetchQuery({ queryKey: ['x'], queryFn, retry: shouldRetry, retryDelay: 0 })
      .catch(() => undefined);

    expect(queryFn).toHaveBeenCalledTimes(3);
    expect(fake.captures).toHaveLength(1);
  });

  it.each([
    ['INVALID_RESPONSE', apiError(null, 'INVALID_RESPONSE')],
    ['UNKNOWN_ERROR', apiError(null, 'UNKNOWN_ERROR')],
    ['TypeError do mapper', new TypeError('x')],
  ])('AC9: %s gera um report', async (_name, error) => {
    await createQueryClient()
      .fetchQuery({ queryKey: ['x'], queryFn: () => Promise.reject(error), retry: false })
      .catch(() => undefined);

    expect(fake.captures).toHaveLength(1);
  });

  it('AC9: chave sem string no inicio nao leva queryRoot', async () => {
    await createQueryClient()
      .fetchQuery({ queryKey: [{ q: 'a' }], queryFn: () => Promise.reject(apiError(500, 'X')), retry: false })
      .catch(() => undefined);

    expect(fake.captures[0]?.context).toEqual({ source: 'query' });
  });

  it.each([apiError(500, 'INTERNAL_ERROR'), apiError(null, 'NETWORK_ERROR')])(
    'AC9: mutation com falha inesperada gera um report sem as variaveis',
    async (error) => {
      await runMutation(createQueryClient(), error, { password: 'senha-secreta-123' });

      expect(fake.captures).toEqual([{ error, context: { source: 'mutation' } }]);
      expect(JSON.stringify(fake.captures)).not.toContain('senha-secreta-123');
    },
  );

  const handled: [number, string][] = [
    [400, 'MALFORMED_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [403, 'MERCHANT_PERMISSION_REQUIRED'],
    [403, 'MERCHANT_ADMIN_REQUIRED'],
    [404, 'PRODUCT_NOT_FOUND'],
    [409, 'EMAIL_ALREADY_IN_USE'],
    [422, 'VALIDATION_ERROR'],
    [429, 'RATE_LIMITED'],
  ];

  it.each(handled)('AC10: query com %i %s nao gera report', async (status, code) => {
    await createQueryClient()
      .fetchQuery({ queryKey: ['x'], queryFn: () => Promise.reject(apiError(status, code)), retry: false })
      .catch(() => undefined);

    expect(fake.captures).toEqual([]);
  });

  it.each(handled)('AC10: mutation com %i %s nao gera report', async (status, code) => {
    await runMutation(createQueryClient(), apiError(status, code));

    expect(fake.captures).toEqual([]);
  });
});
