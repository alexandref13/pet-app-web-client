import { appConfig } from '@/app/config/app-config';
import type { MonitoringConfig } from '@/app/config/monitoring-config';
import {
  noopErrorReporter,
  queueErrorReports,
  registerErrorReporter,
  type ErrorReporter,
} from '@/shared/error-reporter/error-reporter';

type SentryAdapterModule = { createSentryErrorReporter: (config: MonitoringConfig) => ErrorReporter };

let isRegistered = false;

// Raiz de composição: a única que escolhe fornecedores de serviços externos (docs/arquitetura.md).
// Monitoramento só liga em build de produção com DSN (toMonitoringConfig); senão fica o noop e o Sentry
// nunca é carregado. O adaptador vem por import() dinâmico (chunk próprio) e a fachada guarda uma fila
// curta até ele chegar. Idempotente.
export function registerServices(
  monitoring: MonitoringConfig | null = appConfig.monitoring,
  loadSentryAdapter: () => Promise<SentryAdapterModule> = () => import('@/app/adapters/sentry-error-reporter'),
): void {
  if (isRegistered) return;
  isRegistered = true;
  if (monitoring === null) return;
  queueErrorReports();
  loadSentryAdapter()
    .then((adapter) => registerErrorReporter(adapter.createSentryErrorReporter(monitoring)))
    // Chunk bloqueado (ad blocker) ou SDK falhou: segue sem monitoramento, em silêncio
    .catch(() => registerErrorReporter(noopErrorReporter));
}
