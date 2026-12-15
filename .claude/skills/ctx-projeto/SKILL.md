---
name: ctx-projeto
description: Visão geral do Pet App Web-client (site do cliente/tutor, React+Vite+TS, irmão do app mobile, mesma base do dashboard ../web): objetivo, estrutura de src/, comandos yarn, porta 5174, proxy /api, o que foi herdado e o que falta. Carregue em toda task.
---

# Projeto: Pet App — Web-client (site do cliente)

## Objetivo
Site **para clientes** (tutores de pet): o mesmo produto do app `../mobile`, no navegador, mobile-first. Escopo do v1 igual ao Mobile v1: **só agendamento** (produtos, carrinho e pedidos ficam para depois). O dashboard do lojista continua em `../web`.
- **Código:** cópia da base do dashboard (`../web`, WEB-001…024): mesma stack, camadas, sessão, http-client, Sentry, tema, tokens e testes.
- **Telas e regras:** portadas do mobile (`../mobile/src/modules/*`), que é a referência de comportamento (nunca dependência).
- **Visual:** design em validação no Figma (`../design/web-client-v1/`, README com rotas e regras de layout). **Ainda não aplicado:** os estilos são os neutros do dashboard.
- API: `../backend/docs/api/` (somente leitura).

## Estado (2026-12-15)
- WC-014: design v1 aplicado (só tema claro, SiteHeader/SiteFooter/tab bar sticky); ver `ctx-feature-layout-theme`.
- WC-001 (esqueleto): base do dashboard sem o que é do lojista, rotas do cliente, layout do site (cabeçalho + barra de abas), entrar, criar conta, confirmar e-mail, Início provisório. Próximas: `tasks/BACKLOG.md`.
- Ainda não é repositório git (`git init` pendente de decisão do usuário).

## Estrutura real
```
index.html, vite.config.ts   sem tema inline (site só claro), alias @/→src/, proxy /api→DEV_BACKEND_URL, porta 5174 (5173 = dashboard), Sentry "pet-app-web-client"
src/app/                     App, AppProviders, SplashScreen, query-client, services.ts (só Sentry lazy), setup-session-{bridge,sync}, adapters/sentry
src/navigation/              RootRouter (sem porteiro), PublicRoutes (entrar, criar conta), PrivateRoutes (SiteLayout), AfterSignInRedirect, PlaceholderPage, SiteLayout/, paths.ts, nav-items.ts
src/store/                   use-session-store, use-email-verification-prompt-store (só memória)
src/data/                    datasource (http-client: Bearer + refresh single-flight; public-routes = as do mobile), repository, dtos, models, queries (me, sign-out)
src/modules/                 auth (login, cadastro, confirmar e-mail), home (Início provisório)
src/shared/                  components, helpers, utils, validation, theme, error-reporter
src/test/                    espelha src/; support/ (session: cliente fictício, images, query-client, render-with-providers com estado de navegação)
```

## Comandos
| Ação | Comando |
|---|---|
| instalar | `yarn install --frozen-lockfile` (nunca npm); dependência nova só com spec |
| rodar | `yarn dev` → http://localhost:5174 (proxy `/api` → `DEV_BACKEND_URL`, padrão :8080) |
| lint · tipos · testes · build | `yarn lint` · `yarn typecheck` · `yarn test` · `yarn build` |
| backend | `../backend`: `docker-compose up -d postgres` + `./gradlew bootRun` (:8080) |

## Regras herdadas que valem
- `FRESHNESS`/`READER_OPTIONS`, retry só de rede, um dono por query (`ctx-convencoes`). Teto do JS inicial: 500 kB como no dashboard (medir ao portar módulos grandes; páginas pesadas por `lazy()`).
- Breakpoints 768 / 1024 / 1200; mobile-first (`ctx-feature-layout-theme`).

## Pendências e débitos
- Decisões abertas (README do design): explorar e perfil da loja **públicos** sem login? hospedagem/CORS; refresh token no `localStorage` (XSS) × cookie `httpOnly`.
- `localStorage` usa as mesmas chaves do dashboard (`petapp.refresh_token`): ok em origens diferentes; se os dois sites dividirem um domínio, trocar o prefixo.
- Testes no navegador e leitor de tela pendentes.

## Padrões
`docs/fluxo-de-trabalho.md` · `docs/arquitetura.md` · `docs/padrao-de-codigo.md` · `docs/definicao-de-pronto.md`.
