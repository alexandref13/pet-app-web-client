import * as Sentry from '@sentry/react';
import type { ErrorEvent } from '@sentry/react';

import type { MonitoringConfig } from '@/app/config/monitoring-config';
import { createSentryErrorReporter } from '@/app/adapters/sentry-error-reporter';
import { ApiError } from '@/data/datasource/api-error';

// SDK real em jsdom. O wrapper do init guarda o resultado do nosso beforeSend e devolve null: nada sai da rede
const recorded = vi.hoisted(() => [] as ErrorEvent[]);

vi.mock('@sentry/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@sentry/react')>();
  return {
    ...actual,
    init: (options: import('@sentry/react').BrowserOptions) =>
      actual.init({
        ...options,
        transport: () => ({ send: () => Promise.resolve({}), flush: () => Promise.resolve(true) }),
        beforeSend: async (event, hint) => {
          const result = await options.beforeSend?.(event, hint);
          if (result) recorded.push(result);
          return null;
        },
      }),
  };
});

const config: MonitoringConfig = { dsn: 'https://public@o0.ingest.sentry.io/0', environment: 'test', release: 'pet-app-web@test' };

async function settle() {
  await Sentry.flush(100);
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('createSentryErrorReporter com o SDK real', () => {
  beforeEach(() => {
    recorded.length = 0;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(async () => {
    await Sentry.close();
    vi.restoreAllMocks();
  });

  it('capture gera um evento sem dados pessoais e so com o id do usuario', async () => {
    const reporter = createSentryErrorReporter(config);
    reporter.setUser('uuid-1');

    reporter.recordError(new Error('falhou para maria@x.com'), { source: 'query', queryRoot: 'team' });
    await settle();

    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.exception?.values?.[0]?.value).toBe('falhou para [email]');
    expect(recorded[0]?.user).toEqual({ id: 'uuid-1' });
    expect(recorded[0]?.tags).toMatchObject({ source: 'query', query_root: 'team' });
    expect(recorded[0]?.environment).toBe('test');
  });

  it('erro lancado em handler/timer (window.onerror) vira um evento (AC8)', async () => {
    createSentryErrorReporter(config);
    // Como o navegador, o jsdom repassa o erro ao Vitest como "não tratado": o preventDefault marca como tratado
    const markHandled = (event: Event) => event.preventDefault();
    window.addEventListener('error', markHandled);

    window.dispatchEvent(
      new ErrorEvent('error', { error: new Error('WEB-009 smoke'), message: 'WEB-009 smoke', cancelable: true }),
    );
    await settle();
    window.removeEventListener('error', markHandled);

    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.exception?.values?.[0]?.value).toBe('WEB-009 smoke');
  });

  it('unhandledrejection: ApiError 404 nao gera evento; Error comum gera um', async () => {
    createSentryErrorReporter(config);

    window.dispatchEvent(
      new PromiseRejectionEvent('unhandledrejection', {
        promise: Promise.resolve(),
        reason: new ApiError({ status: 404, code: 'PRODUCT_NOT_FOUND', message: 'x' }),
      }),
    );
    window.dispatchEvent(
      new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: new Error('rejeitou') }),
    );
    await settle();

    expect(recorded).toHaveLength(1);
    expect(recorded[0]?.exception?.values?.[0]?.value).toBe('rejeitou');
  });

  it('erro ja reportado pela fachada nao gera segundo evento ao escapar como unhandledrejection', async () => {
    const reporter = createSentryErrorReporter(config);
    const error = new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'x' });

    reporter.recordError(error, { source: 'mutation' });
    window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: error }));
    await settle();

    expect(recorded).toHaveLength(1);
  });

  it('breadcrumbs: so navegacao, sem query; console e outras categorias ficam de fora', async () => {
    const reporter = createSentryErrorReporter(config);

    console.error('x@y.com');
    Sentry.addBreadcrumb({ category: 'ui.click', message: 'botao' });
    window.history.pushState({}, '', '/produtos?q=maria@x.com');
    reporter.recordError(new Error('x'), { source: 'query' });
    await settle();

    const breadcrumbs = recorded[0]?.breadcrumbs ?? [];
    expect(breadcrumbs.length).toBeGreaterThan(0);
    expect(breadcrumbs.every((breadcrumb) => breadcrumb.category === 'navigation')).toBe(true);
    expect(JSON.stringify(breadcrumbs)).not.toContain('maria');
    window.history.pushState({}, '', '/');
  });
});
