import * as Sentry from '@sentry/react';

import type { MonitoringConfig } from '@/app/config/monitoring-config';
import { BREADCRUMB_OPTIONS } from '@/app/adapters/sentry/sentry-options';
import { createSentryErrorReporter } from '@/app/adapters/sentry-error-reporter';
import { ApiError } from '@/data/datasource/api-error';

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  captureException: vi.fn(),
  setUser: vi.fn(),
  breadcrumbsIntegration: vi.fn((options: unknown) => ({ name: 'Breadcrumbs', options })),
}));

const config: MonitoringConfig = { dsn: 'https://k@o0.ingest.sentry.io/1', environment: 'production', release: 'pet-app-web@abc' };

describe('createSentryErrorReporter', () => {
  it('chama init uma vez com as opcoes e troca Breadcrumbs, removendo Console', () => {
    createSentryErrorReporter(config);

    expect(Sentry.init).toHaveBeenCalledTimes(1);
    const options = vi.mocked(Sentry.init).mock.calls[0]?.[0];
    expect(options).toMatchObject({ dsn: config.dsn, environment: 'production', release: 'pet-app-web@abc' });
    const integrations = (options?.integrations as (defaults: { name: string }[]) => { name: string }[])([
      { name: 'Breadcrumbs' },
      { name: 'Console' },
      { name: 'GlobalHandlers' },
    ]);
    expect(integrations.map((integration) => integration.name)).toEqual(['GlobalHandlers', 'Breadcrumbs']);
    expect(Sentry.breadcrumbsIntegration).toHaveBeenCalledWith(BREADCRUMB_OPTIONS);
  });

  it('capture de erro comum envia tags de origem e pilha de componentes', () => {
    const error = new Error('x');

    createSentryErrorReporter(config).recordError(error, { source: 'route-boundary', componentStack: '\n at Page' });

    expect(Sentry.captureException).toHaveBeenCalledWith(error, {
      tags: { source: 'route-boundary' },
      contexts: { react: { componentStack: '\n at Page' } },
    });
  });

  it('capture de ApiError 503 envia code, status, trace_id e fingerprint, sem details', () => {
    const error = new ApiError({
      status: 503,
      code: 'UNAVAILABLE',
      message: 'x',
      traceId: 'trace-1',
      details: [{ field: 'email', message: 'maria@x.com' }],
    });

    createSentryErrorReporter(config).recordError(error, { source: 'query', queryRoot: 'products' });

    const [, captureContext] = vi.mocked(Sentry.captureException).mock.calls[0] ?? [];
    expect(captureContext).toEqual({
      tags: { source: 'query', query_root: 'products', api_code: 'UNAVAILABLE', api_status: '503' },
      contexts: { api_error: { code: 'UNAVAILABLE', status: 503, trace_id: 'trace-1' } },
      fingerprint: ['api-error', 'UNAVAILABLE', '503', 'products'],
    });
    expect(JSON.stringify(captureContext)).not.toContain('maria');
  });

  it('ApiError sem status usa "none" e a origem no fingerprint', () => {
    createSentryErrorReporter(config).recordError(new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'x' }), { source: 'mutation' });

    expect(vi.mocked(Sentry.captureException).mock.calls[0]?.[1]).toMatchObject({
      fingerprint: ['api-error', 'NETWORK_ERROR', 'none', 'mutation'],
    });
  });

  it('o adaptador nunca lanca: falhas de captureException e setUser sao engolidas', () => {
    vi.mocked(Sentry.captureException).mockImplementationOnce(() => {
      throw new Error('sdk quebrou');
    });
    vi.mocked(Sentry.setUser).mockImplementationOnce(() => {
      throw new Error('sdk quebrou');
    });
    const reporter = createSentryErrorReporter(config);

    expect(() => reporter.recordError(new Error('x'), { source: 'query' })).not.toThrow();
    expect(() => reporter.setUser('uuid-1')).not.toThrow();
  });

  it('setUserId envia so o id e null limpa o usuario', () => {
    const reporter = createSentryErrorReporter(config);

    reporter.setUser('uuid-1');
    reporter.setUser(null);

    expect(vi.mocked(Sentry.setUser).mock.calls).toEqual([[{ id: 'uuid-1' }], [null]]);
  });

  describe('erro repetido (WEB-014 F8)', () => {
    const FIVE_MIN_MS = 5 * 60_000;
    const outage = () => new ApiError({ status: 503, code: 'UNAVAILABLE', message: 'x' });

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-11-29T10:00:00Z'));
    });
    afterEach(() => vi.useRealTimers());

    it('AC8: o mesmo ApiError 5 vezes dentro de 5 min envia uma vez; depois de 5 min envia de novo', () => {
      const reporter = createSentryErrorReporter(config);

      for (let i = 0; i < 5; i += 1) {
        reporter.recordError(outage(), { source: 'query', queryRoot: 'agenda' });
        vi.setSystemTime(Date.now() + 30_000);
      }
      expect(Sentry.captureException).toHaveBeenCalledTimes(1);

      vi.setSystemTime(new Date('2026-11-29T10:00:00Z').getTime() + FIVE_MIN_MS);
      reporter.recordError(outage(), { source: 'query', queryRoot: 'agenda' });
      expect(Sentry.captureException).toHaveBeenCalledTimes(2);
    });

    it('AC8: a janela conta do ultimo envio, nao do ultimo descarte (4:59 ainda segura, 5:00 libera)', () => {
      const start = new Date('2026-11-29T10:00:00Z').getTime();
      const reporter = createSentryErrorReporter(config);
      const context = { source: 'query', queryRoot: 'agenda' } as const;

      reporter.recordError(outage(), context);
      vi.setSystemTime(start + 2 * 60_000);
      reporter.recordError(outage(), context);
      vi.setSystemTime(start + FIVE_MIN_MS - 1);
      reporter.recordError(outage(), context);
      expect(Sentry.captureException).toHaveBeenCalledTimes(1);

      vi.setSystemTime(start + FIVE_MIN_MS);
      reporter.recordError(outage(), context);
      expect(Sentry.captureException).toHaveBeenCalledTimes(2);

      // O reenvio de 5:00 abre uma janela nova: 5:01 volta a ser repetido
      vi.setSystemTime(start + FIVE_MIN_MS + 60_000);
      reporter.recordError(outage(), context);
      expect(Sentry.captureException).toHaveBeenCalledTimes(2);
    });

    it('AC8: fingerprints diferentes (codigo, status, raiz da query, origem) sao enviados cada um', () => {
      const reporter = createSentryErrorReporter(config);
      const query = { source: 'query', queryRoot: 'agenda' } as const;

      reporter.recordError(outage(), query);
      reporter.recordError(new ApiError({ status: 503, code: 'OTHER', message: 'x' }), query);
      reporter.recordError(new ApiError({ status: 500, code: 'UNAVAILABLE', message: 'x' }), query);
      reporter.recordError(outage(), { source: 'query', queryRoot: 'me' });
      reporter.recordError(outage(), { source: 'mutation' });

      expect(Sentry.captureException).toHaveBeenCalledTimes(5);
    });

    it('AC8: erro que nao e ApiError (bug) e sempre enviado', () => {
      const reporter = createSentryErrorReporter(config);

      for (let i = 0; i < 3; i += 1) reporter.recordError(new TypeError('x'), { source: 'query', queryRoot: 'agenda' });

      expect(Sentry.captureException).toHaveBeenCalledTimes(3);
    });

    it('AC8: o descartado continua marcado como reportado (o beforeSend nao o envia de novo)', () => {
      const reporter = createSentryErrorReporter(config);
      const first = outage();
      const repeated = outage();
      reporter.recordError(first, { source: 'query', queryRoot: 'agenda' });
      reporter.recordError(repeated, { source: 'query', queryRoot: 'agenda' });

      const options = vi.mocked(Sentry.init).mock.calls[0]?.[0] as unknown as { beforeSend: (e: object, h: { originalException: unknown }) => unknown };
      const event = { message: 'x' };

      expect(options.beforeSend(event, { originalException: repeated })).toBeNull();
    });

    it('AC8: guarda no maximo 100 fingerprints (o mais antigo e esquecido)', () => {
      const reporter = createSentryErrorReporter(config);
      for (let i = 0; i < 101; i += 1) reporter.recordError(outage(), { source: 'query', queryRoot: `root-${i}` });
      expect(Sentry.captureException).toHaveBeenCalledTimes(101);

      // root-0 saiu do mapa: volta a ser enviado; root-100 (o mais novo) segue segurado
      reporter.recordError(outage(), { source: 'query', queryRoot: 'root-100' });
      expect(Sentry.captureException).toHaveBeenCalledTimes(101);
      reporter.recordError(outage(), { source: 'query', queryRoot: 'root-0' });
      expect(Sentry.captureException).toHaveBeenCalledTimes(102);
    });

    it('AC8: o reenvio depois da janela vai para o fim da fila do limite (nao e esquecido como o mais antigo)', () => {
      const reporter = createSentryErrorReporter(config);
      const at = (queryRoot: string) => reporter.recordError(outage(), { source: 'query', queryRoot });
      for (let i = 0; i < 100; i += 1) at(`root-${i}`);

      vi.setSystemTime(Date.now() + FIVE_MIN_MS);
      at('root-0'); // expirou: reenviado e passa a ser o mais novo
      expect(Sentry.captureException).toHaveBeenCalledTimes(101);
      at('root-100'); // 101o fingerprint: sai o mais antigo, que agora e root-1
      expect(Sentry.captureException).toHaveBeenCalledTimes(102);

      at('root-0'); // ainda dentro da janela e ainda guardado
      expect(Sentry.captureException).toHaveBeenCalledTimes(102);
    });

    it('AC8: trocar de usuario (ou sair) zera os repetidos; o mesmo usuario nao', () => {
      const reporter = createSentryErrorReporter(config);
      const context = { source: 'query', queryRoot: 'agenda' } as const;

      reporter.recordError(outage(), context);
      reporter.setUser('user-1');
      reporter.recordError(outage(), context);
      expect(Sentry.captureException).toHaveBeenCalledTimes(2);

      reporter.setUser('user-1');
      reporter.recordError(outage(), context);
      expect(Sentry.captureException).toHaveBeenCalledTimes(2);

      reporter.setUser(null);
      reporter.recordError(outage(), context);
      expect(Sentry.captureException).toHaveBeenCalledTimes(3);
    });
  });
});
