import type { ErrorEvent, EventHint } from '@sentry/react';

import type { MonitoringConfig } from '@/app/config/monitoring-config';
import { BREADCRUMB_OPTIONS, MAX_BREADCRUMBS, buildSentryOptions } from '@/app/adapters/sentry/sentry-options';
import { ApiError } from '@/data/datasource/api-error';

const config: MonitoringConfig = { dsn: 'https://k@o0.ingest.sentry.io/1', environment: 'staging', release: 'pet-app-web@abc' };

function build(wasReported: (error: unknown) => boolean = () => false) {
  return buildSentryOptions(config, { integrations: [], wasReported });
}

function runBeforeSend(options: ReturnType<typeof build>, event: Partial<ErrorEvent>, hint: EventHint) {
  return options.beforeSend?.({ type: undefined, ...event }, hint);
}

describe('buildSentryOptions', () => {
  it('AC4: opcoes exatas, sem replay nem tracing', () => {
    const options = build();

    expect(options).toMatchObject({
      dsn: config.dsn,
      environment: 'staging',
      release: 'pet-app-web@abc',
      tracesSampleRate: 0,
      maxBreadcrumbs: MAX_BREADCRUMBS,
      dataCollection: { userInfo: false, cookies: false, urlQueryParams: false, httpBodies: [] },
    });
    expect(MAX_BREADCRUMBS).toBe(20);
    expect(BREADCRUMB_OPTIONS).toEqual({ dom: false, fetch: false, xhr: false, sentry: false, history: true });
    expect(options).not.toHaveProperty('replaysSessionSampleRate');
    expect(options).not.toHaveProperty('replaysOnErrorSampleRate');
    expect(options).not.toHaveProperty('tracePropagationTargets');
  });

  it.each([
    [400, 'MALFORMED_REQUEST'],
    [401, 'UNAUTHORIZED'],
    [403, 'FORBIDDEN'],
    [403, 'MERCHANT_PERMISSION_REQUIRED'],
    [403, 'MERCHANT_ADMIN_REQUIRED'],
    [404, 'PRODUCT_NOT_FOUND'],
    [409, 'EMAIL_ALREADY_IN_USE'],
    [422, 'VALIDATION_ERROR'],
    [429, 'RATE_LIMITED'],
  ])('AC10: beforeSend descarta ApiError %i %s', (status, code) => {
    const originalException = new ApiError({ status, code, message: 'x' });

    expect(runBeforeSend(build(), { message: 'x' }, { originalException })).toBeNull();
  });

  it('AC10: mantem o evento de um ApiError 500', () => {
    const originalException = new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'x' });

    expect(runBeforeSend(build(), { message: 'x' }, { originalException })).not.toBeNull();
  });

  it('AC11: descarta evento automatico (sem tag source) de erro ja reportado pela fachada', () => {
    const error = new Error('x');
    const options = build((candidate) => candidate === error);

    expect(runBeforeSend(options, { message: 'x' }, { originalException: error })).toBeNull();
    expect(runBeforeSend(options, { message: 'x', tags: { source: 'query' } }, { originalException: error })).not.toBeNull();
  });

  it('aplica o scrubber ao evento', () => {
    const result = runBeforeSend(
      build(),
      { message: 'erro maria@x.com', user: { id: 'u1', email: 'maria@x.com' } },
      { originalException: new Error('x') },
    );

    expect(result).toMatchObject({ message: 'erro [email]', user: { id: 'u1' } });
    expect(result).not.toHaveProperty('user.email');
  });

  it('beforeBreadcrumb deixa passar so navegacao', () => {
    const options = build();

    expect(options.beforeBreadcrumb?.({ category: 'console', message: 'x' }, undefined)).toBeNull();
    expect(options.beforeBreadcrumb?.({ category: 'navigation', data: { from: '/a', to: '/b?q=1' } }, undefined)).toMatchObject({
      data: { to: '/b' },
    });
  });
});
