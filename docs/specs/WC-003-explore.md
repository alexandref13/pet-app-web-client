# WC-003 — Explore: stores that offer services, name search in the URL

## Goal
`/explorar` lists the stores that offer services (20 per page) as `StoreCard`s that open `/lojas/:id`, with a store-name search and the page in the URL. Public for guests. The header search (≥ 1024) becomes a real search that opens Explorar with the term. Same behaviour as MOB-011/027 `ServiceStoreList`, with the web layout of design frame 03.

## Acceptance criteria
- [ ] Given anyone (guest or signed in) on `/explorar`, then the page renders inside `SiteLayout` with `h1` "Explorar" and calls `GET /stores?offers=services&page=0&size=20` (no `q`), guest without `Authorization`.
- [ ] Given the list loads, then each store is a `StoreCard` in a list: cover photo (or placeholder with the store icon), name, "Bairro, Cidade/UF" or "Endereço não informado"; the whole card is one link to `/lojas/<id>` whose accessible name contains the name and the address line.
- [ ] Given the user types in "Buscar pet shop" (label visible), when typing pauses 300 ms or Enter is pressed, then the URL becomes `/explorar?busca=<trimmed term>` (history **replace**, page reset), and the request carries `q=<term>`; clearing the field (or "Limpar busca") removes `busca`.
- [ ] Given more than one page, when "Próxima página"/"Página anterior" is used, then the URL gets `?pagina=<n>` (1-based, history **push**), the request uses `page=n-1`, the previous page stays visible while the next loads, and focus moves to the results summary.
- [ ] Given back/forward or a pasted URL with `busca`/`pagina`, then the field, the list and the pager match the URL. Invalid `pagina` (0, negative, text) → page 1; `busca` is trimmed and cut at 120 chars; unknown params (e.g. the design's `servico`) are ignored and dropped on the next write.
- [ ] Given `pagina` past the last page, then the URL is replaced by the last page (or page 1 when there are no results) without flashing the empty state.
- [ ] Given a result, then a polite status reads "N lojas" / "N lojas para “termo”" (1 → "1 loja"); it changes only when a new result is applied.
- [ ] Given no store offers services (no term), then EmptyState "Nenhuma loja com serviços" + "Volte mais tarde."; given a term with no match, then "Nenhuma loja encontrada" + "Tente buscar por outro nome." + "Limpar busca" (focus goes to the search field).
- [ ] Given the first load fails (network, 5xx, `INVALID_RESPONSE`), then ErrorState with `getErrorMessage` + "Tentar novamente" (refetch); a failure while changing page keeps the previous page and shows the error with retry.
- [ ] Given a cached list (< 5 min, `FRESHNESS.catalog`), when the user leaves and comes back to the same URL, then 0 new requests.
- [ ] Given width < 1024, then the search sits under the `h1` at full width and the cards are 1 column (< 768) / 2 columns (≥ 768); given ≥ 1024, the search sits in a 280 px left column card and the results in the right column (2 columns). 320 px: no horizontal scroll; 200% zoom reflows; touch targets ≥ 44 px < 768.
- [ ] Given width ≥ 1024 on any page except `/explorar`, when the user submits the header search "Buscar pet shop", then they go to `/explorar?busca=<term>` (empty → `/explorar`); on `/explorar` the header search is not rendered (only one search field).
- [ ] Keyboard/screen reader: one `h1`; search is a `role="search"` form with a labelled `type="search"` input; cards in a `ul`; visible focus on cards and pager; images decorative (`alt=""`).
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green.

## Scope
**In:** `stores` module (data, list controller, page, StoreCard), `/explorar` route, header search form, address formatter, store icon, tests.
**Out:** `/lojas/:id` page (WC-004 — the card links to `paths.storeProfile(id)`, which 404s to `/` until then); service-type, distance, size, "aberto agora", rating, map/list toggle, sort and favourites from the design (no API support — see Assumptions); product stores (`offers=products`, out of v1).

## Context used
- `ctx-convencoes`: data layer per module, `FRESHNESS.catalog`, components link by prop (no `paths` in `shared/`), constants for asserted texts, mapper fails closed, `<img>` sizes from `image-sizes.ts`.
- `ctx-dominio`: public routes mirror the mobile; errors envelope.
- `ctx-feature-layout-theme`: mobile-first `@media` only from `breakpoints.ts`; header search slot is a placeholder Link "until WC-003"; icons only in `Icon/icons.tsx`.
- MOB-011/027 (`../mobile/.claude/skills/ctx-feature-stores`): `StoreList` + `toStoreListItemView`, "Endereço não informado", "Nenhuma loja com serviços"/"Volte mais tarde.", lenient display (blank `image_url` → null, address all-or-nothing), `storesKeys`, cache `catalog`.
- Dashboard reference: `../web/src/modules/products/{controllers/use-product-list.ts, service/product-list-params.ts, presentation/components/ProductSearch, data/queries/{products-keys,use-products-query}.ts}` (debounced search, URL params `busca`/`pagina`, out-of-range, summary, `keepPreviousData`).
- WC-016 (`docs/specs/WC-016-guest-mode.md`): single route tree; Explorar outside `RequireAccount`; `explore` already in `RETURNABLE_PATTERNS` (search kept); `GET /stores` already in `public-routes.ts`.

## Files
| Action | Path | What |
|---|---|---|
| create | `src/modules/stores/data/dtos/store-dto.ts`, `data/models/store.ts` | `StoreDto`, `StorePageDto`; `Store { id, name, imageUrl, address }`, `StoreAddress`, `StoreOffer = 'services'\|'products'`, `StoreListParams { offer, q, page }` (0-based), `StorePage` |
| create | `src/modules/stores/data/datasource/stores-datasource.ts`, `data/repository/stores-repository.ts` | `GET /stores` with `offers`, `q` (omitted when empty), `page`, `size: 20`; `toStore`/`toStorePage` (fail closed) |
| create | `src/modules/stores/data/queries/stores-keys.ts`, `use-stores-query.ts` | `storesKeys` (`all`, `lists()`, `list(params)`, `details()`, `detail(id)` — WC-004 uses `detail`); `useStoresQuery(params)` with `FRESHNESS.catalog` + `keepPreviousData` |
| create | `src/modules/stores/service/explore-params.ts` | `parseExploreParams(URLSearchParams)` → `{ term, page }`, `toExploreSearch({ term, page })`, `MAX_SEARCH_LENGTH = 120` |
| create | `src/modules/stores/service/store-formatters.ts` | `toStoreCardView(store)`, `ADDRESS_NOT_INFORMED`, `resultsSummary(total, term)` |
| create | `src/modules/stores/controllers/use-explore.ts` | search/debounce/pager/out-of-range/summary/states (mirror of the dashboard `use-product-list`), texts as exported constants |
| create | `src/modules/stores/presentation/pages/ExplorePage/ExplorePage.tsx` (+ css) | owns `useSearchParams`; layout grid; status; list; Pagination |
| create | `src/modules/stores/presentation/components/StoreSearch/StoreSearch.tsx` (+ css) | `role="search"` form, `TextField type="search"`, clear button |
| create | `src/shared/components/StoreCard/StoreCard.tsx` (+ css) | presentational: `name`, `imageUrl`, `addressLabel`, `to` (link by prop), `headingLevel?` |
| create | `src/shared/helpers/address-lines.ts` | `addressShortLine(address)` → "Bairro, Cidade/UF" (port of mobile `addressOneLine(..., 'short')`; WC-009 reuses) |
| edit | `src/shared/components/Icon/icons.tsx`, `src/shared/theme/image-sizes.ts` | `StoreIcon` (design `store`); `STORE_COVER_WIDTH_PX`/`STORE_COVER_HEIGHT_PX` (132) |
| edit | `src/navigation/paths.ts` | `storeProfile: '/lojas/:storeId'` + builder `storeProfilePath(id)` (route itself is WC-004) |
| edit | `src/navigation/RootRouter.tsx` | `paths.explore` → `ExplorePage` (replaces `PlaceholderPage`), outside `RequireAccount` |
| edit | `src/navigation/SiteLayout/SiteHeader.tsx` (+ css), `layout-texts.ts` | slot = search form (navigates to `/explorar?busca=`), hidden on `/explorar` (`useMatch`); `SEARCH_LABEL` "Buscar pet shop" |

## Solution design
- **URL is the state.** `ExplorePage` reads `busca`/`pagina` with `parseExploreParams` and writes with `setSearchParams(toExploreSearch(next), { replace })` (term → replace, page → push). `toExploreSearch` writes only non-default values (no `pagina=1`, no empty `busca`). Controller never imports React Router (dashboard rule).
- **Search:** controlled field with debounce 300 ms (one cancelable timer + ref of the latest text, as the dashboard), `maxLength=120`, Enter submits now, blank applies at once. URL → field sync during render (back/forward). `q` sent trimmed; backend does accent-/case-insensitive "name contains".
- **Paging:** shared `Pagination` (aria-disabled ends). After a page change, focus the status paragraph (`tabIndex=-1`) and scroll it into view; search changes keep focus in the field.
- **States** (only in the results column; search always visible): first load `Loading` "Carregando lojas"; error `ErrorState`; empty / search-empty `EmptyState` (`headingLevel 2`, store icon); page-loading = previous page with `aria-busy` on the list.
- **StoreCard** (design `.store-card`): `li > a` card; cover 132 px tall, `width:100%`, `object-fit: cover`, `loading="lazy"`, `alt=""`, on error/`null` → placeholder (`--color-bg-subtle` + `StoreIcon` 48); body = name (`h2`, `break-word`) + muted address line. Hover/focus ring on the link; `key={imageUrl ?? 'none'}` on the image to reset the failed state.
- **Layout (CSS Module, mobile-first):** base = one column, gap `--space-4`; cards grid 1 col. `@media (min-width: 768px)`: cards 2 cols. `@media (min-width: 1024px)`: page grid `280px minmax(0,1fr)`, the search form becomes a card (`--radius-lg`, border, padding) at the top of the left column, sticky not required. The search form is **one DOM element** placed by grid (no duplicated inputs).
- **Header search:** `<form role="search" aria-label="Buscar pet shop">` with a visually-hidden label and an input in the existing `.search` style, submit by Enter (plus an icon button with accessible name "Buscar"); `navigate(paths.explore + toExploreSearch({ term, page: 1 }))`. Not rendered when `useMatch(paths.explore)`. Still ≥ 1024 only (CSS as today).
- **Mapper:** body not object / `items` not array / item without string `id`/`name` / non-numeric totals → `INVALID_RESPONSE`. Display lenient: blank `image_url` → `null`; `address` used only if `neighborhood`, `city`, `state` are non-blank strings, else "Endereço não informado".
- **Guest:** nothing extra — `GET /stores` is public and the page has no account action.

## Consumed API contract
| Method | Route | Auth | Request | 200 | Errors |
|---|---|---|---|---|---|
| GET | `/stores` | public (token ignored) | `offers=services` (required), `q` (optional, ≤ 120, omitted when empty), `page` 0-based, `size=20` | `{ items: [{ id, name, image_url \| null, address \| null }], page, size, total_items, total_pages }`, ordered by name; past the end → `items: []` with real totals | `400 MALFORMED_REQUEST` (page/size not numeric), `422 VALIDATION_ERROR` (`offers`, `q` > 120, page/size range) — both prevented client-side, shown as generic error |

Source: `../backend/docs/api/stores.md#get-stores`. `Cache-Control: max-age=60` + `ETag` handled by the browser. **There is no service/type filter** on `GET /stores` (nor a cross-store service search in `services.md`), so the design's `?servico=` filter is not built.

## Implementation steps
1. Data layer + `explore-params` + formatters (+ tests).
2. `use-explore`, `StoreSearch`, `StoreCard`, `ExplorePage`, route; update the WC-016 guest request inventory (`/explorar` now = exactly 1 `GET /stores`, no `Authorization`).
3. Header search form last.

## Expected tests (`src/test/`)
- `modules/stores/data/repository/stores-repository.test.ts`: query string (no `q` when empty), mapping, lenient image/address, `INVALID_RESPONSE` cases.
- `modules/stores/service/explore-params.test.ts`: parse (invalid page, trim, 120 cut, unknown params ignored) and write (defaults omitted). `store-formatters.test.ts`: address line, "Endereço não informado", summary singular/plural/with term.
- `modules/stores/controllers/use-explore.test.tsx`: debounce 300 ms, Enter immediate, clear, replace vs push, URL → field sync, out-of-range redirect, summary stable while loading.
- `modules/stores/presentation/pages/ExplorePage/ExplorePage.integration.test.tsx` (fake datasource, `MemoryRouter`): list, card link `/lojas/<id>`, paging with focus on status, back restores term/page, empty, search-empty + Limpar busca, error + retry, cache hit = 0 requests, guest session.
- `shared/components/StoreCard/StoreCard.test.tsx`: link name, placeholder on `null` and on image error.
- Narrow viewport: CSS-module assertion that `ExplorePage.module.css` base rules are single column and the 768/1024 blocks hold the 2-col cards and the `280px` grid.
- `navigation/SiteLayout/SiteHeader.test.tsx`: submit → `/explorar?busca=…`, empty → `/explorar`, not rendered on `/explorar`. Guest inventory test updated.

## Risks
- Card as one big link: long accessible name; mitigated by short content (name + one address line).
- WC-016 must land first (route tree); if not, the route goes in `PrivateRoutes` and the guest AC waits.
- `/lojas/:id` links dead until WC-004 (unknown path → `/`).

## Assumptions
- A1: URL params in Portuguese like the dashboard — `busca` and `pagina` — instead of `q`/`servico` (task wording); the API `q` is sent from `busca`.
- A2: Numbered pager (shared `Pagination`, page in URL) instead of "Carregar mais": restores exactly on back/reload and is the dashboard pattern.
- A3: Design filters other than name search (service type, distance, size, open now, rating, map, sort, favourite, price badges) are dropped — no API. The 280 px column holds only the search card.
- A4: Header search label changes to "Buscar pet shop" (it no longer promises service search).
- A5: Explorar route is eager (no `lazyPage` in the web-client yet); `StoreCard` lives in `shared/` because WC-012 (Início showcase) will reuse it.

## Blocking questions
