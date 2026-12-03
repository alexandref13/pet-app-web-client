import type { Breadcrumb, Event } from '@sentry/react';

// Limpeza de dados pessoais antes de qualquer evento sair do navegador. Só tipos do SDK (import type):
// o código é testável sem o Sentry e entra no chunk lazy apenas via sentry-error-reporter.

const MAX_DEPTH = 6;
const TRUNCATED = '[Truncated]';
const FILTERED = '[Filtered]';
const USER_AGENT_HEADER = 'User-Agent';
const NAVIGATION_CATEGORY = 'navigation';
const UNPARSEABLE_URL = '[url]';
// Base só para o `new URL` aceitar caminhos relativos
const URL_BASE = 'http://x';
const ABSOLUTE_URL = /^[a-z][a-z\d+.-]*:/i;

// JWT: três blocos base64url separados por ponto, o primeiro começa com "eyJ"
const JWT_PATTERN = /\beyJ[\w-]+\.[\w-]+\.[\w-]+/g;
// Cabeçalho Authorization copiado para uma mensagem
const BEARER_PATTERN = /\bBearer\s+\S+/gi;
const EMAIL_PATTERN = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)+/g;
// Token opaco (refresh token = 43 caracteres base64url): 32+ caracteres isolados
const OPAQUE_TOKEN_PATTERN = /(?<![\w-])[A-Za-z0-9_-]{32,}(?![\w-])/g;
// UUID tem 36 caracteres com hífens e casaria com o token opaco: precisa ficar intacto
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Senha temporária: 16 caracteres do alfabeto sem 0 O o 1 l I (backend docs/api/team.md)
const TEMPORARY_PASSWORD_PATTERN = /(?<![\w-])[2-9A-HJ-NP-Za-km-np-z]{16}(?![\w-])/g;
// Telefone brasileiro: DDI 55 opcional, DDD (com ou sem parênteses), 8 ou 9 dígitos
const PHONE_PATTERN = /(?<![\w-])(?:\+?55[\s.-]?)?\(?\d{2}\)?[\s.-]?\d{4,5}[\s.-]?\d{4}(?![\w-])/g;
// Ids de diagnóstico (trace_id do SDK com 32 hex; span_id e o trace_id do backend com 16 hex) não são dados
// pessoais, mas casariam com as regras de token opaco e de senha temporária: passam intactos, só por chave
const DIAGNOSTIC_ID_KEY = /^(?:trace_id|span_id|parent_span_id)$/;
const HEX_ID = /^[0-9a-f]{16}(?:[0-9a-f]{16})?$/i;
// Chaves de objeto que nunca levam o valor adiante
const SENSITIVE_KEY = /pass(word)?|senha|secret|token|authorization|cookie|e-?mail|phone|telefone|whatsapp|special_?care/i;

// Ordem importa: do mais específico para o mais genérico
export function scrubText(text: string): string {
  return text
    .replace(JWT_PATTERN, '[jwt]')
    .replace(BEARER_PATTERN, 'Bearer [token]')
    .replace(EMAIL_PATTERN, '[email]')
    .replace(OPAQUE_TOKEN_PATTERN, (match) => (UUID_PATTERN.test(match) ? match : '[token]'))
    .replace(TEMPORARY_PASSWORD_PATTERN, '[secret]')
    .replace(PHONE_PATTERN, '[phone]');
}

// Só origem + caminho: query string e hash podem ter busca, e-mail, ids
export function scrubUrl(url: string): string {
  try {
    const parsed = new URL(url, URL_BASE);
    return ABSOLUTE_URL.test(url) ? `${parsed.origin}${parsed.pathname}` : parsed.pathname;
  } catch {
    return UNPARSEABLE_URL;
  }
}

export function scrubValue(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return scrubText(value);
  if (typeof value !== 'object' || value === null) return value;
  if (depth >= MAX_DEPTH) return TRUNCATED;
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, depth + 1));
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, scrubEntry(key, item, depth + 1)]));
}

function scrubEntry(key: string, item: unknown, depth: number): unknown {
  if (SENSITIVE_KEY.test(key)) return FILTERED;
  if (DIAGNOSTIC_ID_KEY.test(key) && typeof item === 'string' && HEX_ID.test(item)) return item;
  return scrubValue(item, depth);
}

function scrubRecord<T extends object>(record: T): T {
  return scrubValue(record) as T;
}

export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category !== NAVIGATION_CATEGORY) return null;
  const { from, to } = (breadcrumb.data ?? {}) as { from?: unknown; to?: unknown };
  return {
    ...breadcrumb,
    data: {
      from: typeof from === 'string' ? scrubUrl(from) : undefined,
      to: typeof to === 'string' ? scrubUrl(to) : undefined,
    },
    message: breadcrumb.message === undefined ? undefined : scrubText(breadcrumb.message),
  };
}

function scrubRequest(request: NonNullable<Event['request']>): NonNullable<Event['request']> {
  const { url, headers, method } = request;
  const userAgent = headers?.[USER_AGENT_HEADER];
  return {
    ...(url === undefined ? {} : { url: scrubUrl(url) }),
    ...(method === undefined ? {} : { method }),
    ...(userAgent === undefined ? {} : { headers: { [USER_AGENT_HEADER]: userAgent } }),
  };
}

export function scrubEvent<T extends Event>(event: T): T {
  const scrubbed: T = { ...event };
  if (event.message !== undefined) scrubbed.message = scrubText(event.message);
  if (event.logentry) {
    const { message, params } = event.logentry;
    scrubbed.logentry = {
      ...event.logentry,
      ...(message === undefined ? {} : { message: scrubText(message) }),
      ...(params === undefined ? {} : { params: scrubValue(params) as unknown[] }),
    };
  }
  if (event.exception?.values) {
    // O stacktrace (arquivos, funções, linhas) fica como está
    scrubbed.exception = {
      ...event.exception,
      values: event.exception.values.map((item) =>
        item.value === undefined ? item : { ...item, value: scrubText(item.value) },
      ),
    };
  }
  if (event.breadcrumbs) {
    scrubbed.breadcrumbs = event.breadcrumbs
      .map(scrubBreadcrumb)
      .filter((breadcrumb): breadcrumb is Breadcrumb => breadcrumb !== null);
  }
  if (event.extra) scrubbed.extra = scrubRecord(event.extra);
  if (event.contexts) scrubbed.contexts = scrubRecord(event.contexts);
  if (event.tags) scrubbed.tags = scrubRecord(event.tags);
  if (event.request) scrubbed.request = scrubRequest(event.request);
  if (event.user) {
    // Do usuário só o id (UUID da conta); IP, e-mail e nome nunca
    if (typeof event.user.id === 'string') scrubbed.user = { id: event.user.id };
    else delete scrubbed.user;
  }
  return scrubbed;
}
