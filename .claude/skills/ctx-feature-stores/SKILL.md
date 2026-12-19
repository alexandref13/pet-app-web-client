---
name: ctx-feature-stores
description: Lojas no web-client (WC-003, WC-004, WC-012) — Explorar (/explorar, busca e página na URL, GET /stores), perfil da loja (/lojas/:storeId, serviços paginados, contatos, "Agendar"), StoreCard, storesKeys, ExploreSearchForm, SiteHeader com busca. Use em tasks que tocam descoberta de lojas, perfil da loja ou o link para o agendamento.
---

# Lojas: Explorar e perfil (web-client)

Referência de comportamento: mobile `ctx-feature-stores`. API: `../backend/docs/api/stores.md`, `services.md`. Rotas públicas (visitante vê): `ctx-feature-guest-mode`.

## Explorar (WC-003)
- Estado na URL: `?busca=` → API `q`; `?pagina=n` → `page = n-1`; canonizado com replace — `src/modules/stores/presentation/pages/ExplorePage/ExplorePage.tsx`, `service/explore-params.ts`. O controller `use-explore.ts` não importa React Router.
- `GET /stores` não tem filtro por tipo de serviço (o `?servico=` do design não existe na API); a vitrine usa `{ offer: 'services', q: '', page: 0 }`.
- Com `keepPreviousData`, falha numa chave nova deixa `data === undefined`: manter a página anterior com erro exige cópia no controller (`use-explore.ts`).
- Seed atual: as 3 lojas demo têm serviços (inclui Empório Felino).

## Busca do cabeçalho (WC-003/WC-012)
- `src/navigation/ExploreSearchForm` (`variant` header/hero; botão com texto real "Buscar", só ícone < 768) é um formulário real que vai a `/explorar?busca=`.
- `SiteHeader` esconde a busca em `/` e `/explorar` (`useMatch`); a regra `.links + .accountList` mantém a Conta à direita sem o slot.
- 🟢 `ExploreSearchForm` importa `modules/stores/service/explore-params` (deveria subir para `shared`).

## Perfil da loja (WC-004)
- `GET /stores/{id}` + `GET /stores/{id}/services` (paginado, "Mostrar mais serviços"): `modules/stores/data/queries/use-store-{profile,services}-query.ts`; `storesKeys.services(id)` fica sob `detail(id)` (invalidar o detalhe leva os serviços; `lists()` não) — `src/data/queries/stores-keys.ts`.
- `/lojas/abc` ou UUID inexistente → "Loja indisponível" com foco. Contatos em `StoreContacts` (espaço inicial fora do `visually-hidden`: o nome acessível perde o espaço dentro dele).
- Contrato com o agendamento: `bookingPath(storeId, serviceId)` e `BOOKING_SERVICE_PARAM` ('servico') em `src/navigation/paths.ts`; `acceptedSizesLabel` (`shared/utils/pet-sizes.ts`) e `formatDuration` (`shared/utils/duration.ts`).
- "Mostrar mais": `Button` com `aria-busy` + `aria-disabled` (focável); falha da próxima página troca para "Tentar novamente" + `role="alert"` — `src/shared/components/Button/Button.tsx`. 🟢 foco no 1º novo via `children[i]?.querySelector('a')` depende do DOM; "N serviços" conta linhas carregadas.
- CSS: grade ≥ 1024 com cartão em 2 linhas precisa de `grid-template-rows: auto 1fr`; título só no desktop = `composes: visually-hidden from global` desfeito em 1024 com seletor de duas classes.

## Dados e compartilhados
- Camada de dados em `src/data/` (`datasource/stores-datasource.ts`, `repository/stores-repository.ts`, `models/store.ts`, `queries/{stores-keys,use-stores-query}.ts`) — movida na WC-012 para a Início ler sem importar o módulo.
- `StoreCard` (shared), `shared/utils/store-card-view.ts` (`toStoreCardView`), `shared/helpers/is-plain-left-click.ts` (não checa `defaultPrevented`: o chamador soma `event.defaultPrevented ||`), `paths.storeProfile`/`storeProfilePath`.
- Chunk lazy `src/modules/stores/stores-pages.ts` (públicas: o visitante baixa ao abrir).

## Testes
- `LocationProbe` tem `data-testid="search"`; `requestsSince(from)` expõe configs axios (ex.: sem Authorization em rota pública) — `src/test/support/`; fixtures `src/test/support/stores.ts`.

## Histórico
- WC-003 (2026-12-19): Explorar com busca/página na URL.
- WC-004 (2026-12-19): perfil da loja, serviços paginados, "Agendar".
- WC-012 (2026-12-19): dados de lojas para `src/data/`, `ExploreSearchForm` compartilhado.
