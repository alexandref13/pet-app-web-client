import { isReportableError } from '@/shared/error-reporter/is-reportable-error';

// Porta de monitoramento de erros no nosso vocabulário (sem tipos de SDK). Módulos importam só a fachada
// `errorReporter`; o fornecedor (Sentry) é registrado em src/app/services.ts. Sem registro vale o noop.
export type ErrorSource = 'route-boundary' | 'react-root' | 'query' | 'mutation';
export type ErrorContext = { source: ErrorSource; componentStack?: string; queryRoot?: string };
export interface ErrorReporter {
  recordError(error: unknown, context: ErrorContext): void;
  setUser(id: string | null): void;
}

export const noopErrorReporter: ErrorReporter = { recordError: () => undefined, setUser: () => undefined };

const MAX_QUEUED_ERRORS = 10;

type QueuedError = { error: unknown; context: ErrorContext };

let current: ErrorReporter = noopErrorReporter;
// Fila curta enquanto o adaptador carrega (import dinâmico); null = sem fila (noop ou já registrado)
let queue: { errors: QueuedError[]; userId: string | null | undefined } | null = null;

// Monitoramento nunca derruba a UI
function safely(action: () => void): void {
  try {
    action();
  } catch {
    // ignorado de propósito
  }
}

// Começa a guardar (até 10 erros e o último usuário) o que chegar antes de o adaptador carregar
export function queueErrorReports(): void {
  if (current === noopErrorReporter && queue === null) queue = { errors: [], userId: undefined };
}

// Só src/app/ chama. Entrega a fila ao novo adaptador; registrar o noop descarta a fila
export function registerErrorReporter(adapter: ErrorReporter): void {
  const pending = queue;
  queue = null;
  current = adapter;
  if (!pending) return;
  // Usuário primeiro: os erros da fila já saem com o user.id
  if (pending.userId !== undefined) {
    const { userId } = pending;
    safely(() => adapter.setUser(userId));
  }
  pending.errors.forEach(({ error, context }) => safely(() => adapter.recordError(error, context)));
}

export const errorReporter: ErrorReporter = {
  recordError: (error, context) => {
    if (queue) {
      if (queue.errors.length < MAX_QUEUED_ERRORS) queue.errors.push({ error, context });
      return;
    }
    safely(() => current.recordError(error, context));
  },
  setUser: (id) => {
    if (queue) {
      queue.userId = id;
      return;
    }
    safely(() => current.setUser(id));
  },
};

// Só falhas inesperadas (ver isReportableError); 4xx são estados tratados pela UI
export function recordUnexpectedError(error: unknown, context: ErrorContext): void {
  if (isReportableError(error)) errorReporter.recordError(error, context);
}
