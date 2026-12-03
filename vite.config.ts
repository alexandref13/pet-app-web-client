/// <reference types="vitest/config" />
import { execSync } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';

import { sentryVitePlugin } from '@sentry/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const DEFAULT_SENTRY_PROJECT = 'pet-app-web-client';

// Release = pet-app-web-client@<sha do git>; sem git (ou fora de um repositório) fica indefinido
function gitRelease(): string | undefined {
  try {
    const sha = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return sha ? `pet-app-web-client@${sha}` : undefined;
  } catch {
    return undefined;
  }
}

// Em dev o navegador chama /api (mesma origem) e o Vite repassa ao backend: o backend não tem CORS
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendUrl = env.DEV_BACKEND_URL ?? 'http://localhost:8080';
  const release = env.SENTRY_RELEASE?.trim() || gitRelease();
  // Source maps só existem quando serão enviados ao Sentry e apagados de dist/ (nunca públicos)
  const authToken = env.SENTRY_AUTH_TOKEN?.trim();
  const sentryOrg = env.SENTRY_ORG?.trim();
  if (authToken && !sentryOrg) throw new Error('SENTRY_ORG is required when SENTRY_AUTH_TOKEN is set');
  return {
    plugins: [
      react(),
      ...(authToken
        ? [
            sentryVitePlugin({
              org: sentryOrg,
              project: env.SENTRY_PROJECT?.trim() || DEFAULT_SENTRY_PROJECT,
              authToken,
              release: { name: release },
              sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
              telemetry: false,
              // Por padrão o plugin só registra o erro de upload; aqui a falha derruba o build (nada de release sem mapas)
              errorHandler: (error) => {
                throw error;
              },
            }),
          ]
        : []),
    ],
    define: { __APP_RELEASE__: JSON.stringify(release ?? '') },
    build: { sourcemap: authToken ? ('hidden' as const) : false },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      // 5173 é o dashboard (web/): os dois rodam juntos em dev
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': { target: backendUrl, changeOrigin: true, rewrite: (path) => path.replace(/^\/api/, '') },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./vitest.setup.ts'],
      include: ['src/test/**/*.test.{ts,tsx}'],
      clearMocks: true,
      css: { modules: { classNameStrategy: 'non-scoped' } },
    },
  };
});
