import * as Sentry from '@sentry/react';
import type { CaptureContext } from '@sentry/react';

import { BREADCRUMB_OPTIONS, buildSentryOptions } from '@/app/adapters/sentry/sentry-options';
import type { MonitoringConfig } from '@/app/config/monitoring-config';
import { isApiError } from '@/data/datasource/api-error';
import type { ErrorContext, ErrorReporter } from '@/shared/error-reporter/error-reporter';

// Adaptador do Sentry: único arquivo que importa o SDK (regra de ESLint). services.ts o carrega por
// import() dinâmico, então SDK, opções e scrubber ficam num chunk próprio, fora do bundle inicial.
const REPLACED_INTEGRATIONS = ['Breadcrumbs', 'Console'];
const NO_STATUS = 'none';
// Mesmo ApiError (código, status, origem) repetido dentro desta janela não vira outro evento: numa queda do backend
// cada refetch falha igual e gastaria a cota
const REPEAT_WINDOW_MS = 5 * 60_000;
const MAX_TRACKED_FINGERPRINTS = 100;

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

// Todo ApiError nasce em toApiError com a mesma pilha: sem fingerprint viram uma issue só
function toFingerprint(error: unknown, context: ErrorContext): string[] | undefined {
  if (!isApiError(error)) return undefined;
  return ['api-error', error.code, String(error.status ?? NO_STATUS), context.queryRoot ?? context.source];
}

function toCaptureContext(error: unknown, context: ErrorContext, fingerprint: string[] | undefined): CaptureContext {
  const tags: Record<string, string> = { source: context.source };
  const contexts: Record<string, Record<string, unknown>> = {};
  if (context.queryRoot) tags.query_root = context.queryRoot;
  if (context.componentStack) contexts.react = { componentStack: context.componentStack };
  if (isApiError(error)) {
    tags.api_code = error.code;
    tags.api_status = String(error.status ?? NO_STATUS);
    // Nunca error.details: pode ecoar o que o usuário digitou
    contexts.api_error = { code: error.code, status: error.status, trace_id: error.traceId };
  }
  return { tags, contexts, ...(fingerprint ? { fingerprint } : {}) };
}

// Inicia o SDK e devolve a porta. Nunca lança para quem chama: falha do SDK é engolida
export function createSentryErrorReporter(config: MonitoringConfig): ErrorReporter {
  const reported = new WeakSet<object>();
  // Fingerprint (ApiError) -> instante do último envio; Map guarda a ordem de inserção, então o primeiro é o mais antigo
  const lastSentAt = new Map<string, number>();
  // Outra conta (ou saída) começa do zero: o erro repetido de uma não esconde o da outra
  let currentUserId: string | null = null;

  // Erro que não é ApiError (bug) sempre passa; ApiError igual dentro da janela é descartado
  const isRepeated = (fingerprint: string[] | undefined): boolean => {
    if (!fingerprint) return false;
    const key = fingerprint.join('|');
    const now = Date.now();
    const previous = lastSentAt.get(key);
    if (previous !== undefined && now - previous < REPEAT_WINDOW_MS) return true;
    lastSentAt.delete(key);
    lastSentAt.set(key, now);
    if (lastSentAt.size > MAX_TRACKED_FINGERPRINTS) lastSentAt.delete(lastSentAt.keys().next().value as string);
    return false;
  };
  // Se o init lançar, o .catch de registerServices (services.ts) mantém o noop
  Sentry.init(
    buildSentryOptions(config, {
      // Troca Breadcrumbs (só navegação) e tira Console; mantém globalHandlers, dedupe etc.
      integrations: (defaults) => [
        ...defaults.filter((integration) => !REPLACED_INTEGRATIONS.includes(integration.name)),
        Sentry.breadcrumbsIntegration(BREADCRUMB_OPTIONS),
      ],
      wasReported: (error) => isObject(error) && reported.has(error),
    }),
  );
  return {
    recordError: (error, context) => {
      try {
        if (isObject(error)) reported.add(error);
        const fingerprint = toFingerprint(error, context);
        if (isRepeated(fingerprint)) return;
        Sentry.captureException(error, toCaptureContext(error, context, fingerprint));
      } catch {
        // monitoramento nunca derruba o app
      }
    },
    setUser: (id) => {
      if (id !== currentUserId) {
        currentUserId = id;
        lastSentAt.clear();
      }
      try {
        Sentry.setUser(id === null ? null : { id });
      } catch {
        // idem
      }
    },
  };
}
