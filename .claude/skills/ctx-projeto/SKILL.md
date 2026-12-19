---
name: ctx-projeto
description: Visão geral do Pet App Web-client (site do cliente/tutor, React+Vite+TS, irmão do app mobile, mesma base do dashboard ../web): objetivo, estrutura de src/ e módulos, comandos yarn, porta 5174, proxy /api, teto de JS, estado da paridade WC-001…017. Carregue em toda task.
---

# Projeto: Pet App — Web-client (site do cliente)

## Objetivo
Site **para clientes** (tutores de pet): o mesmo produto do app `../mobile`, no navegador, mobile-first. Escopo do v1 igual ao Mobile v1: **só agendamento** (produtos, carrinho e pedidos ficam para depois). O dashboard do lojista continua em `../web`.
- **Código:** cópia da base do dashboard (`../web`, WEB-001…024): mesma stack, camadas, sessão, http-client, Sentry, tema, tokens e testes.
- **Telas e regras:** portadas do mobile (`../mobile/src/modules/*`), que é a referência de comportamento (nunca dependência).
- **Visual:** design v1 (`../design/web-client-v1/`, README com rotas e regras de layout) aplicado só no tema claro (WC-014).
- API: `../backend/docs/api/` (somente leitura).

## Estado (2026-12-19)
- Paridade com o mobile v1 (só agendamento) entregue: WC-001…017. As 5 abas têm páginas reais (Início, Explorar, Agenda, Pets, Conta); `PlaceholderPage` foi removido (WC-007).
- Design v1 aplicado (WC-014, só claro). Visitante navega Início/Explorar/perfil da loja sem login (WC-016).
- Mapa por tema: `INDEX.md` (guest-mode, home, stores, booking-appointments, pets, account, auth-session, layout-theme). Backlog: `tasks/BACKLOG.md`.
- Ainda não é repositório git (`git init` pendente de decisão do usuário).

## Estrutura real
```
index.html, vite.config.ts   sem tema inline (site só claro), alias @/→src/, proxy /api→DEV_BACKEND_URL, porta 5174 (5173 = dashboard), Sentry "pet-app-web-client"
src/app/                     App, AppProviders, SplashScreen, query-client, services.ts (só Sentry lazy), setup-session-{bridge,sync}, adapters/sentry
src/navigation/              RootRouter (árvore única), GuestOnly, RequireAccount, AfterSignInRedirect, LoginPromptDialog, use-account-gate, return-path, requirements-return, SiteLayout/, ExploreSearchForm/, lazy-page, paths.ts, nav-items.ts
src/store/                   use-session-store, use-email-verification-prompt-store (só memória), use-booking-draft-store (sessionStorage)
src/data/                    datasource (http-client: Bearer + refresh single-flight; public-routes), repository, dtos, models, queries — dados de 2+ módulos: me, pets, lojas, agendamentos, requisitos
src/modules/                 auth, account, home, pets, stores, appointments (cada um com controllers/data/service/presentation; páginas pesadas em *-pages.ts lazy)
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
- `FRESHNESS`/`READER_OPTIONS`, retry só de rede, um dono por query (`ctx-convencoes`). Teto do JS inicial: 500 kB (principal 476,6 kB + `rolldown-runtime` 0,77 kB em 2026-12-19; `ctx-feature-home` § Orçamento); páginas pesadas por `lazyPage`.
- Breakpoints 768 / 1024 / 1200; mobile-first (`ctx-feature-layout-theme`).

## Pendências e débitos
- Decidido: explorar e perfil da loja são públicos (WC-003/004/016). Abertas: hospedagem/CORS; refresh token no `localStorage` (XSS) × cookie `httpOnly`.
- `localStorage` usa as mesmas chaves do dashboard (`petapp.refresh_token`): ok em origens diferentes; se os dois sites dividirem um domínio, trocar o prefixo.
- Testes no navegador e leitor de tela pendentes.

## Padrões
`docs/fluxo-de-trabalho.md` · `docs/arquitetura.md` · `docs/padrao-de-codigo.md` · `docs/definicao-de-pronto.md`.
