/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_SENTRY_ENVIRONMENT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Injetado pelo vite.config.ts (define): `pet-app-web@<git sha>` ou '' quando desconhecido
declare const __APP_RELEASE__: string;
