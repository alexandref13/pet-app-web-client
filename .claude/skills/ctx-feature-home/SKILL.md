---
name: ctx-feature-home
description: Início do web-client (WC-012, WC-016) — HomePage para visitante e logado, saudação, busca grande (ExploreSearchForm hero), vitrine de lojas (StoreShowcase), AccountSections lazy (próximo agendamento + resumo de pets), atalhos (HomeShortcuts), aviso de fim de sessão, orçamento de requisições e de JS. Use em tasks que tocam a tela Início ou o teto de 500 kB do bundle.
---

# Início (web-client)

Referência de comportamento: mobile `ctx-feature-*` da Início (MOB-033). Visitante/guardas: `ctx-feature-guest-mode`.

## Comportamento
- `src/modules/home/presentation/pages/HomePage/HomePage.tsx` (eager, rota `/`): visitante e logado na mesma página; `useHome` (`controllers/use-home.ts`) lê `useMeQuery({ enabled: isAuthenticated })` e expõe `isGuest`, aviso de sessão encerrada e erro.
- Query desabilitada fica `pending`: carregando = `isAuthenticated && me.isPending` (`use-home.ts`).
- Seções reusam o hook da página dona, com os mesmos params (zero requisição extra): `useAppointmentsInfiniteQuery('upcoming')` (`use-next-appointment.ts`), `usePetsQuery()` (`use-pets-summary.ts`), `useStoresQuery({ offer: 'services', q: '', page: 0 })` (`use-store-showcase.ts`).
- `AccountSections` (próximo agendamento + pets, só logado) é chunk lazy via `home-account-sections.ts`, com `Suspense` próprio na grade e `SectionLoading` com os títulos reais.
- Atalhos (`HomeShortcuts`, 4 logado): visitante clicando num que exige conta abre o `LoginPromptDialog` sem mudar a URL (foco volta ao atalho no Esc).
- Rótulos de agendamento vêm de `src/shared/utils/{appointment-labels,civil-date-labels}.ts`; `SectionHeading` com `min-height: var(--touch-target)` alinha títulos com e sem link; token `--showcase-card-width`; `ButtonLink.labelSuffix`.
- `SiteHeader` esconde a busca em `/` (a faixa tem a própria, `ExploreSearchForm variant="hero"`).

## Orçamento
- Requisições: visitante = 1 `GET /stores`; logado = `GET /me`, agendamentos, pets e lojas, sem duplicar; testes em `src/test/navigation/request-inventory-{guest,signed-in}.test.tsx` (ver `ctx-convencoes` § Orçamento).
- `queryClient.clear()` no fim da sessão faz a vitrine montada pedir de novo (sair na Início = `POST /auth/logout` + 1 `GET /stores`, 0 `/me*`).
- JS: o principal ficou em 476,6 kB (+ `rolldown-runtime` 0,77 kB pré-carregado, conta no inicial; teto 500 kB). A Início é ansiosa; candidatos a sair do principal: vitrine de lojas e o caminho do `LoginPromptDialog`.
- Teste: `vi.mock` de chunk lazy pode devolver promise pendente (prova que visitante não pede o chunk e testa o fallback); após `mountReloaded()` o primeiro `main` é o do splash (usar `screen.*`).

## Pendências
- 🟢 Próximo item pode ter começado dentro dos 30 s de cache (A3 da WC-012).
- 🟢 Carregando de visitante sem h1 (WC-011).

## Histórico
- WC-012 (2026-12-19): Início real (busca, vitrine, atalhos, AccountSections lazy), dados de lojas para `src/data`.
- WC-016 (2026-12-19): Início serve visitante; aviso de sessão encerrada.
