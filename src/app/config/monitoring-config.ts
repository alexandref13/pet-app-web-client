export type MonitoringConfig = {
  dsn: string;
  environment: string;
  release: string | undefined;
};

type MonitoringInput = {
  dsn: string | undefined;
  environment: string | undefined;
  release: string | undefined;
  isProduction: boolean;
};

const DEFAULT_ENVIRONMENT = 'production';

// null = monitoramento desligado: sem DSN ou fora de build de produção (dev/testes nunca enviam)
export function toMonitoringConfig({ dsn, environment, release, isProduction }: MonitoringInput): MonitoringConfig | null {
  const trimmedDsn = dsn?.trim();
  if (!isProduction || !trimmedDsn) return null;
  return {
    dsn: trimmedDsn,
    environment: environment?.trim() || DEFAULT_ENVIRONMENT,
    release: release || undefined,
  };
}
