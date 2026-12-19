---
name: ctx-feature-guest-mode
description: Modo visitante e guardas de rota do web-client (WC-016) — árvore única de rotas, GuestOnly, RequireAccount, LoginPrompt/LoginPromptDialog, useAccountGate, caminho de volta (return-path, RETURNABLE_PATTERNS), SESSION_REQUIRED no httpClient, useGoHomeOnSessionEnd, useRouteNotice, inventário de requisições do visitante. Use em tasks que criam rota nova, protegem ação por login ou mexem em Entrar/Criar conta.
---

# Modo visitante e guardas (web-client)

Referência de comportamento: mobile `ctx-feature-session` (MOB-033). Sessão em si: `ctx-feature-auth-session`.

## Comportamento
- Uma só árvore de rotas em `src/navigation/RootRouter.tsx`; `PublicRoutes`/`PrivateRoutes`/`PlaceholderPage` não existem mais. Status `unknown` → `SplashScreen`; `*` → Início.
- Públicas dentro do `SiteLayout`: Início, `/explorar`, `/lojas/:storeId`. Da conta (Agenda, agendar, Pets, Conta, Confirmar e-mail): `RequireAccount` troca o conteúdo da página pelo `LoginPrompt` (h1 mantido); nada do conteúdo monta, então 0 requisição privada.
- `GuestOnly` (`/entrar`, `/criar-conta`, `/esqueci-senha*`, fora do `SiteLayout`): com sessão renderiza `AfterSignInRedirect` no lugar; tem `Suspense` + `RouteErrorBoundary` próprios (`wrapFallback` põe o fallback dentro de `<main>`).
- Visitante = status `unauthenticated`. O `httpClient` rejeita localmente rota protegida com `SESSION_REQUIRED` quando a ponte expõe `hasSession` (sem refresh nem retry) — `src/data/datasource/http-client.ts`.
- Ação de conta dentro de página pública: `useAccountGate()` → `requireAccount(reason, action)` + `<LoginPromptDialog {...dialogProps} />`. Lê a sessão na hora do clique; a ação bloqueada não é retomada após entrar (volta só à origem).
- `Dialog variant="sheet"`: sheet < 768 (safe-area), centralizado ≥ 768; `descriptionId` liga `aria-describedby` — `src/shared/components/Dialog/`.
- Link "Agendar" do visitante (perfil da loja) e atalho da Início: foca o link antes de abrir o diálogo (Safari não foca no clique); clique com Ctrl/⌘/Shift/Alt/meio segue o href (`isPlainLeftClick`).
- Cabeçalho do visitante: "Entrar" com texto em todas as larguras, levando a página atual (`SiteHeader.tsx`).
- `useGoHomeOnSessionEnd`: `navigate` em ref (muda a cada rota); só reage quando o status sai de `authenticated`. Sessão expirada no boot fora de `/` deixa o motivo no store e o aviso aparece depois em Início/Entrar.

## Caminho de volta
- Só em navigation state `{ from }`, nunca na URL; `toSafeReturnPath` aceita só `RETURNABLE_PATTERNS` (match exato, sem `//`, mesma origem) — `src/navigation/return-path.ts`.
- **Rota nova do `SiteLayout` precisa entrar em `RETURNABLE_PATTERNS`**; rotas de auth e `/confirmar-email` ficam fora. `/pets/novo` casa também com `:petId` (idem `/conta/enderecos/novo`).
- Entrar ↔ Criar conta repassam o estado (`toReturnPathState`); `AfterSignInRedirect` decide uma vez ao montar (Confirmar e-mail se houver pedido, senão origem, senão Início).
- `useRouteNotice()` (`use-route-notice.ts`): lê `state.notice` uma vez, limpa o histórico com replace e mostra em `role="status"` já montado após 100 ms.

## Testes
- Visitante: `src/test/navigation/{GuestOnly,LoginPromptDialog,use-account-gate,return-path}.test.*`; inventário de requisições `request-inventory-guest.test.tsx` (`/explorar` é a única rota de visitante com `GET /stores`; Início = 1 `GET /stores`).
- jsdom: `<header>` do `Page` também tem papel `banner` (usar o 1º); Esc do `<dialog>` = `new Event('cancel', { cancelable: true })`. Sonda de location: `<p data-testid>` (`src/test/support/location-probe.tsx`).
- Sair na Início: `POST /auth/logout` + 1 `GET /stores` público (o `queryClient.clear()` refaz a vitrine), 0 `/me*`.

## Histórico
- WC-016 (2026-12-19): modo visitante, árvore única, GuestOnly/RequireAccount, gate, caminho de volta.
- WC-004 (2026-12-19): "Agendar" do visitante com foco no link e `isPlainLeftClick`.
- WC-012 (2026-12-19): atalhos da Início para visitante abrem o sheet sem mudar a URL.
