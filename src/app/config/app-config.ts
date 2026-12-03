import { toMonitoringConfig } from '@/app/config/monitoring-config';

// Configuração pública do app (sem segredos: tudo que começa com VITE_ vai para o bundle).
// Em dev o padrão é /api, repassado ao backend pelo proxy do Vite (vite.config.ts)
const DEFAULT_API_URL = '/api';

export const appConfig = {
  apiUrl: (import.meta.env.VITE_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, ''),
  // O DSN é público por definição (só permite enviar eventos)
  monitoring: toMonitoringConfig({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    environment: import.meta.env.VITE_SENTRY_ENVIRONMENT,
    release: __APP_RELEASE__,
    isProduction: import.meta.env.PROD,
  }),
} as const;
