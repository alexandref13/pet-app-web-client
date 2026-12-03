---
name: ctx-feature-error-monitoring
description: Monitoramento de erros do web-client com Sentry (herdado da WEB-009 do dashboard) — ErrorReporter/errorReporter, recordUnexpectedError (nunca 4xx), createSentryErrorReporter, scrub-event (PII), registerServices, RouteErrorBoundary, source maps, VITE_SENTRY_DSN, installFakeReporter.
---

# Monitoramento de erros (Sentry)

Spec e QA de origem no dashboard: `../web/docs/specs/WEB-009-sentry.md`, `../web/docs/qa/WEB-009-qa.md`; arquitetura `docs/arquitetura.md` § Serviços externos. Irmãos: API-022, MOB-020.

## Comportamento
- Reportados: rota/chunk lazy que falha, crash fora do boundary, erro não tratado, falha inesperada do React Query (rede, `TIMEOUT`, `INVALID_RESPONSE`, 5xx, bugs). **4xx nunca** (nem 429).
- Desligado sem `VITE_SENTRY_DSN` ou fora de `import.meta.env.PROD`. Teste local: `yarn build && yarn preview` com DSN.
- Usuário = só UUID (`me.id`). Sem Replay, `tracesSampleRate: 0`, breadcrumbs só de navegação.

## Arquivos
- `src/shared/error-reporter/{error-reporter,is-reportable-error}.ts` (porta, fachada, noop, fila de 10 erros, `ErrorSource`: `route-boundary`/`react-root`/`query`/`mutation`).
- `src/app/adapters/sentry-error-reporter.ts` (único que importa `@sentry/*`, nunca lança), `src/app/adapters/sentry/{sentry-options,scrub-event}.ts`, `src/app/config/monitoring-config.ts`.
- `src/app/services.ts` (`registerServices`, idempotente, chamado em `main.tsx`), `RouteErrorBoundary`, `src/app/report-uncaught-react-error.ts`, `src/app/query-client.ts`. `setUser(me.id)` ainda não é chamado no web-client: entra com a task da Conta (ver `tasks/BACKLOG.md`).
- Build: `vite.config.ts`, `scripts/assert-no-source-maps.mjs`, `eslint.config.js` (`SENTRY_ONLY_IN_ADAPTER`), README § Monitoramento.
- Testes: `src/test/shared/error-reporter/*`, `src/test/app/adapters/sentry/*`, `sentry-error-reporter{,.integration}.test.ts`; fixture `src/test/support/error-reporter.ts` (`installFakeReporter()`, `restore()` no `afterEach`).

## Estado e dados
- Boot ligado: `queueErrorReports()` + `import()` do adaptador (chunk ~95 kB fora do JS inicial); falha → noop. Fila: usuário entregue primeiro; erro antes do chunk se perde.
- Um evento por erro (`onError` roda após retries); variáveis de mutation nunca vão. `beforeSend` descarta `ApiError` 400–499 e erro já enviado que escapa como `unhandledrejection` (`WeakSet`).
- **Repetição (WEB-014):** `ApiError` com mesmo fingerprint em < 5 min do último envio é descartado; limite 100; `setUser` com outro id zera. Não-`ApiError` sempre vai.

## Privacidade (scrubber)
- SDK 11: `dataCollection` sem userInfo/cookies/query/bodies; `integrations` é função que tira `Breadcrumbs`/`Console`; `beforeBreadcrumb` só navegação.
- `scrubText` em ordem: JWT, Bearer, e-mail, token opaco ≥ 32, senha temporária (16 chars), telefone BR. Chave sensível (`pass|senha|secret|token|authorization|cookie|e-mail|phone|telefone|whatsapp|special_care`) → `[Filtered]`.
- `trace_id`/`span_id` (16/32 hex) passam **por chave + formato** (o de 16 hex colidia com a senha temporária). `request` só origem + caminho; `user` = `{ id }`.

## Build
- Release `pet-app-web@<sha>`. Sem `SENTRY_AUTH_TOKEN`: sem mapas. Com token: `'hidden'` + `@sentry/vite-plugin` com `errorHandler` que lança; sem `SENTRY_ORG` o build cai. `assert-no-source-maps.mjs` reprova `*.map` em `dist/`.

## Pendências
- Manual com conta Sentry: AC17 (mapas), AC20 (fumaça), AC1 sem DSN na Network, Data Scrubber/IP/alerta. 🟢 ESLint não pega `import('@sentry/*')` dinâmico; `scrubUrl` sem `scrubText`; falhas de `restoreSession` no boot não reportadas.

## Como testar
- Chamadores: `installFakeReporter()`. Ids realistas (32/16 hex), nunca `'abc'`. jsdom/React: `ctx-stack` § WEB-009.

## Histórico
WEB-009 (2026-11-26) criação, QA r1 REJECTED (ids hex) → r2; WEB-014 descarte de repetidos.
