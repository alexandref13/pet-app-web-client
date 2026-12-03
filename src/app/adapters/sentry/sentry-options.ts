import type { BrowserOptions, ErrorEvent, EventHint } from '@sentry/react';

import type { MonitoringConfig } from '@/app/config/monitoring-config';
import { scrubBreadcrumb, scrubEvent } from '@/app/adapters/sentry/scrub-event';
import { isApiError } from '@/data/datasource/api-error';

// Só navegação vira breadcrumb (DOM, fetch, xhr e sentry desligados). O console é outra integração
// (consoleIntegration, a partir do SDK 11) e o adaptador a remove da lista; beforeBreadcrumb é a segunda trava.
export const BREADCRUMB_OPTIONS = { dom: false, fetch: false, xhr: false, sentry: false, history: true } as const;
export const MAX_BREADCRUMBS = 20;
// SDK 11 trocou sendDefaultPii por dataCollection: nada de usuário/IP, cookies, query string ou corpo de requisição
export const DATA_COLLECTION = { userInfo: false, cookies: false, urlQueryParams: false, httpBodies: [] };
const FIRST_SERVER_ERROR = 500;

type SentryOptionsDeps = {
  integrations: BrowserOptions['integrations'];
  wasReported: (error: unknown) => boolean;
};

function isHandledClientError(error: unknown): boolean {
  return isApiError(error) && error.status !== null && error.status < FIRST_SERVER_ERROR;
}

export function buildSentryOptions(config: MonitoringConfig, { integrations, wasReported }: SentryOptionsDeps): BrowserOptions {
  return {
    dsn: config.dsn,
    environment: config.environment,
    release: config.release,
    dataCollection: DATA_COLLECTION,
    tracesSampleRate: 0,
    maxBreadcrumbs: MAX_BREADCRUMBS,
    integrations,
    beforeBreadcrumb: (breadcrumb) => scrubBreadcrumb(breadcrumb),
    beforeSend: (event: ErrorEvent, hint: EventHint) => {
      const original = hint.originalException;
      // Rede de segurança: 4xx é estado tratado, nunca vira evento
      if (isHandledClientError(original)) return null;
      // Já enviado pela fachada: o evento automático (unhandledrejection) é duplicado
      if (event.tags?.source === undefined && wasReported(original)) return null;
      return scrubEvent(event);
    },
  };
}
