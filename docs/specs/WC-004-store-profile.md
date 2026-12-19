# WC-004 — Store profile with services and contacts

## Goal
`/lojas/:storeId` shows one store (cover photo, name, address, contacts) and its services, each with duration, price, accepted pet sizes and an "Agendar" action. The page is public. Guests who press Agendar get the login prompt from WC-016, and signed-in users go to the booking route, which WC-005 builds. Same rules as MOB-017/030 (services only, no products tab), laid out like design frame 04.

## Acceptance criteria
- [ ] Given anyone (guest or signed in) opens `/lojas/<id>`, then the page renders inside `SiteLayout` and calls `GET /stores/<id>` (guests send no `Authorization`). Once the profile has `offers.services: true`, it calls `GET /stores/<id>/services?page=0&size=20`. The `h1` and the browser tab title are the store name. While loading, the page title is "Loja" and `Loading` shows "Carregando loja".
- [ ] Given the profile loads, then the page shows the cover photo (`alt=""`; `null` or a failed load shows a placeholder with `StoreIcon`) and the one-line address "Rua, nº, compl. — Bairro, Cidade/UF". When the address is incomplete it shows "Endereço não informado".
- [ ] Given contacts are filled, then only those render, in this order: Ligar `tel:+55<digits>` · WhatsApp `https://wa.me/55<digits>` · Instagram "@handle" · Facebook (display URL) · TikTok "@handle" · Site (display URL). Each `href` is the URL from the API (or the `tel:`/`wa.me` URL built from it), and the visible text uses `formatPhone`/`displayUrl`. Lenient parsing: a phone that does not match `^\d{10,11}$`, a URL that is not `http(s)`, or a handle that is missing hides that contact and does not break the page. External links open in a new tab with "(abre em nova aba)" visually hidden. `tel:` opens in the same tab. When no contact is filled, the contact list is not rendered.
- [ ] Given services load, then they render in a `ul` under the `h2` "Serviços". Each row shows: thumbnail (`Thumbnail`, decorative), name (`h3`, `break-word`), "Banho · 45 min" (type label, with "Outro" for an unknown code), price (`formatCents`), and sizes ("Todos os portes", or "Porte: pequeno e médio" in SMALL → MID → BIG order), plus "Agendar".
- [ ] Given more than 20 services, when "Mostrar mais serviços" is pressed, then the next page is appended (deduplicated by id). The button shows `aria-busy` while loading and disappears on the last page. If the next page fails, the loaded rows stay and an inline error with "Tentar novamente" appears.
- [ ] Given a signed-in user, when they activate "Agendar", then they go to `bookingPath(storeId, serviceId)` = `/lojas/<id>/agendar?servico=<serviceId>`. That route currently renders `RequireAccount` + `PlaceholderPage` "Agendar" until WC-005.
- [ ] Given a guest, when they activate "Agendar", then they stay on the page and `LoginPromptDialog` opens (reason `booking`: "Para agendar um serviço, entre na sua conta ou crie uma."). "Entrar" carries `{ from: '/lojas/<id>' }`, so after signing in the user returns to the store page, not to booking (MOB-033 A2). Esc or "Agora não" closes the dialog and focus returns to that "Agendar".
- [ ] Given each "Agendar", then it is an `<a href>` (`ButtonLink`) whose accessible name is "Agendar <service name>" (label-in-name) and works with Enter. Middle-click or "open in a new tab" gives the booking URL (a guest there sees the `RequireAccount` prompt).
- [ ] Given `offers.services: false`, then no services request is made and an EmptyState shows "Nenhum serviço disponível" + "Esta loja não tem serviços no momento." The same EmptyState appears when the list is `items: []`.
- [ ] Given `GET /stores/<id>` answers `404 STORE_NOT_FOUND` (or `400 MALFORMED_REQUEST` for a non-UUID id) with no cached profile, then the page title is "Loja indisponível" and the page shows "Esta loja não está mais disponível." + a `ButtonLink` "Voltar para Explorar" (`paths.explore`). On 404 only, `storesKeys.lists()` is invalidated once. A services request that answers 404 shows the same message in the services section.
- [ ] Given a cached profile (and list) and a failing refetch, then the cached content stays and no error is shown. A first-load failure (network, 5xx, `INVALID_RESPONSE`) shows `ErrorState` with `getErrorMessage` + "Tentar novamente". A services failure affects only the services section.
- [ ] Given the user returns to the same store within 5 min (`FRESHNESS.catalog`), then no new requests are made.
- [ ] Layout: below 1024 px everything is in one column (cover → address/contacts → services) and the contacts are a list: 1 column below 768, 2 columns from 768 to 1023. From 1024 px the page is a `minmax(0,1fr) 380px` grid with the "Endereço e contatos" card in the right column, next to the cover and services. Service rows below 768 put "Agendar" under the text (min-height 44 px). From 768 the button sits at the right of the row. At 320 px there is no horizontal scroll, and at 200% zoom the layout reflows.
- [ ] A11y: one `h1`. The address/contact block is a `section` labelled by an `h2` "Endereço e contatos" (visible from 1024, visually hidden below). Contacts and services are lists. Icons are `aria-hidden`. Focus is visible on every link. When more services load, a polite status announces "N serviços".
- [ ] After a successful sign-in from the prompt, the user returns to `/lojas/<id>` (pattern in `RETURNABLE_PATTERNS`, matched exactly).
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green.

## Scope
**In:** store profile + services data in `modules/stores`, page, `ServiceRow`, `StoreContacts`, `/lojas/:storeId` route, booking path constant and placeholder route, return patterns, formatters, icons, tests.
**Out:** these design elements, because they have no API: products tab, share, favourite, rating, "Aberto até", distance, opening hours card, "Conversar", "Ver horários livres", the Profissionais/Avaliações/Sobre tabs, breadcrumb. Also out: service detail page, service search (`q`), the real booking page (WC-005), requirements checklist (WC-006), highlighting the Explorar tab on store pages.

## Context used
- `ctx-convencoes`: data layer per module; modules do not import each other; `FRESHNESS.catalog`; mappers fail closed and only `http(s)` URLs become an `href`; `toImageUrl`; components link by prop; asserted texts are exported constants; external link rules; `<img>` sizes come from `image-sizes.ts`.
- `ctx-dominio`: public routes, error envelope, pet size × `accepted_sizes`.
- `ctx-feature-layout-theme`: mobile-first `@media` only from `breakpoints.ts`, tokens only, icons only in `Icon/icons.tsx`, `Page` owns the `h1` and the tab title.
- PENDENTES WC-016: `useAccountGate` + `<LoginPromptDialog {...dialogProps} />`; new pages go into `RETURNABLE_PATTERNS`; jsdom `<dialog>` Esc needs a manual `cancel` event.
- MOB-017/030 (`../mobile/.claude/skills/ctx-feature-stores`): `toStoreProfile` (lenient contacts, all-or-nothing address, required `offers`), `buildContacts`/`displayUrl` (`../mobile/src/modules/stores/service/store-formatters.ts`), `useStoreProfile` (not found only without data, invalidate lists), `useStoreServices` (dedupe, cached list kept), service formatters (`../mobile/src/modules/services/service/service-formatters.ts`; `toBookingService` is not ported, see A3), `../mobile/src/shared/utils/duration.ts`.
- WC-003 spec: `storesKeys`, `paths.storeProfile` + `storeProfilePath(id)`, `StoreIcon`, `address-lines.ts`, store DTO/model/datasource/repository, all reused and extended here.

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/modules/stores/data/{dtos/store-dto.ts,models/store.ts}` | `StoreProfileDto`/`StoreProfile` (`address` full, `phone`, `whatsapp`, `social`, `offers`); `StoreServiceDto`/`StoreService` (`id`, `type`, `name`, `priceCents`, `durationMinutes`, `acceptedSizes`, `imageUrl`), `StoreServicePage` |
| edit | `src/modules/stores/data/datasource/stores-datasource.ts`, `data/repository/stores-repository.ts` | `get(id)`, `listServices(id, page)` (`size: 20`); `toStoreProfile`, `toStoreService`, `toStoreServicePage` |
| edit | `src/modules/stores/data/queries/stores-keys.ts` | `services(storeId)` = `[...detail(storeId), 'services']` |
| create | `src/modules/stores/data/queries/use-store-profile-query.ts`, `use-store-services-query.ts` | profile `useQuery`; services `useInfiniteQuery` (`enabled` by the controller); both `FRESHNESS.catalog` |
| create | `src/modules/stores/service/store-profile-formatters.ts`, `service-formatters.ts` | `toStoreProfileView`, contacts view, `displayUrl`, `NOT_FOUND_MESSAGE`; `serviceTypeLabel`, `toServiceRowView` (meta, price, sizes), texts as constants |
| create | `src/modules/stores/controllers/use-store-profile.ts`, `use-store-services.ts` | states, invalidate-once, load more, summary, `bookingTo` per row |
| create | `src/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.tsx` (+ css) | reads `storeId` with `useParams`; `useAccountGate` + `onBook`; grid layout; renders `LoginPromptDialog` |
| create | `src/modules/stores/presentation/components/{StoreContacts,ServiceRow}/*.tsx` (+ css) | presentational; `ServiceRow` gets `bookingTo` + `onBook(event)` |
| create | `src/shared/utils/duration.ts` | `formatDuration` port ("45 min", "1 h", "1 h 30 min") |
| edit | `src/shared/utils/pet-sizes.ts` | `acceptedSizesLabel(sizes)` ("Todos os portes" / "Porte: pequeno e médio"), reused by WC-005 |
| edit | `src/shared/helpers/address-lines.ts` | `addressFullLine(address)` (mobile `addressOneLine(…, 'full')`) |
| edit | `src/data/datasource/api-error.ts`, `src/shared/helpers/has-api-error-code.ts` | `STORE_NOT_FOUND` constant + re-export |
| edit | `src/shared/components/Icon/icons.tsx`, `src/shared/theme/image-sizes.ts` | `PhoneIcon`, `ChatIcon` (WhatsApp), `InstagramIcon`, `GlobeIcon` (Facebook/TikTok/Site), `PinIcon`; `STORE_PROFILE_COVER_{WIDTH,HEIGHT}_PX` (800×160) |
| edit | `src/navigation/paths.ts` | `booking: '/lojas/:storeId/agendar'` + `bookingPath(storeId, serviceId)` (adds `?servico=`) |
| edit | `src/navigation/RootRouter.tsx` | `paths.storeProfile` → `StoreProfilePage` (public); `paths.booking` → `RequireAccount reason="booking"` + `PlaceholderPage` (replaced in WC-005) |
| edit | `src/navigation/return-path.ts` | `RETURNABLE_PATTERNS` += `paths.storeProfile`, `paths.booking` (search kept) |

## Solution design
- **Data.** The profile loads first. The services query is enabled only when `profile.offers.services` is true (mobile D6). Mapper rules come from mobile: `id`/`name` non-blank and both `offers` booleans are required (otherwise `INVALID_RESPONSE`). Contacts are lenient (invalid → `null`). The address keeps `zip_code`, `street`, `number`, `neighborhood`, `city`, `state` only if all are non-blank (`complement` blank → `null`). Services: `price_cents`/`duration_minutes` must be positive integers and `type`/`name`/`id` strings (otherwise `INVALID_RESPONSE`). `accepted_sizes` absent/`null` → all sizes, `[]` → `INVALID_RESPONSE` (same rule as the WC-005 task), unknown codes are dropped (only unknown codes → no sizes line).
- **Controller `useStoreProfile(storeId)`.** It exposes `view`, `isLoading`, `isNotFound` (`STORE_NOT_FOUND` or `MALFORMED_REQUEST`, and no data), `isError` (`isError && !data && !isNotFound`), `retry`, and `pageTitle` ("Loja" / name / "Loja indisponível"). It invalidates `storesKeys.lists()` in an effect keyed on `isNotFound` for the 404 code. It never imports React Router (the page passes `storeId`).
- **Controller `useStoreServices(storeId, enabled)`.** Mirrors mobile `use-store-services.ts`: `items` deduplicated + `toServiceRowView`, `isEmpty`, `isStoreNotFound`, error only without data, `loadMore` (guarded by `isFetching`), `retryLoadMore`, and `summary` ("1 serviço" / "N serviços", updated only when a page is applied).
- **Agendar.** The page (not the controller, which stays router-free) calls `useAccountGate()` + `useNavigate()`. `onBook(event, to)` calls `event.preventDefault()` and then `requireAccount('booking', () => navigate(to))`. For signed-in users this is the same navigation the link would do. For guests the dialog opens and the URL does not change. The controller adds `bookingTo = bookingPath(storeId, service.id)` to each row view (controllers may import `paths`, as auth controllers do). `ServiceRow` only receives the string.
- **Layout (CSS Module, mobile-first).** The base is a flex column with gap `--space-6`: cover (`width:100%; height:160px; object-fit:cover; border-radius: var(--radius-xl)`), then info `section`, then services `section`. One DOM order at every width. `@media (min-width: 768px)`: the contacts `ul` becomes a 2-column grid, and the service row is a 3-column grid `48px 1fr auto` with the button at the right. `@media (min-width: 1024px)`: the page grid uses areas `"cover info" "services info"`, columns `minmax(0,1fr) 380px`, gap `--space-8`, `align-items:start`. The info section becomes a card (`--radius-lg`, border, `--space-6` padding), the contacts go back to 1 column, and the `h2` becomes visible. Rows are separated by `--color-border` (design `.service-row`). Long names and URLs use `break-word`.
- **Contacts item.** `li > a` with an icon, a title ("Ligar", "WhatsApp", …) and the value, at least 44 px tall below 768. `rel="noopener noreferrer" target="_blank"` on everything except `tel:`.
- **States.** Profile loading/error/not-found replace the whole content (no services section). Services loading uses `Loading` "Carregando serviços". Its error/empty/not-found states use `EmptyState`/`ErrorState` with `headingLevel` 3, inside the services section.

## Consumed API contract
| Method | Route | Auth | Request | 200 | Errors |
|---|---|---|---|---|---|
| GET | `/stores/{store_id}` | public (token ignored) | — | `{ id, name, image_url\|null, address\|null (7 fields), phone\|null, whatsapp\|null, social: { instagram\|tiktok: {handle,url}\|null, facebook\|website: {url}\|null }, offers: { products, services } }` | `400 MALFORMED_REQUEST` (not UUID) → not found; `404 STORE_NOT_FOUND` "Loja não encontrada." |
| GET | `/stores/{store_id}/services` | public | `page` (0-based), `size=20`; no `q` | `{ items: [Service], page, size, total_items, total_pages }`, ordered by name; Service = `{ id, store{id,name}, type, name, description, price_cents, currency, duration_minutes, available_weekdays, accepted_sizes, image_url, photo_image_id, created_at }` | `400 MALFORMED_REQUEST`, `404 STORE_NOT_FOUND`, `422 VALIDATION_ERROR` (prevented on the client) |

Sources: `../backend/docs/api/stores.md#get-storesstore_id`, `../backend/docs/api/services.md#get-storesstore_idservices`. Both routes are already in `public-routes.ts`. `max-age=60` + `ETag` are handled by the browser.

## Implementation steps
1. Data (DTO/model/mapper/keys/queries) + formatters + `duration`/`pet-sizes`/`address-lines` helpers.
2. Controllers, components, page, routes (`storeProfile`, `booking` placeholder), `RETURNABLE_PATTERNS`.

## Expected tests (`src/test/`)
- `modules/stores/data/repository/stores-repository.test.ts` (extend): profile mapping (seed-like store, old `{id,name}`-only body → `INVALID_RESPONSE` because `offers` is missing), invalid phone/URL/handle hidden, address all-or-nothing; services: `accepted_sizes` absent → all, `[]` → invalid, unknown codes dropped, bad price → invalid.
- `service/store-profile-formatters.test.ts`: contact order, `tel:+55…`, `wa.me/55…`, `displayUrl`, full address line / "Endereço não informado". `service-formatters.test.ts`: type labels + "Outro", meta line, sizes label. `shared/utils/duration.test.ts`, `pet-sizes.test.ts` (new function).
- `controllers/use-store-profile.test.tsx`: not found (404 and 400), lists invalidated once only on 404, cached profile + failing refetch keeps data.
- `controllers/use-store-services.test.tsx`: disabled without `offers.services`, dedupe, load more, load-more error keeps rows, summary.
- `presentation/pages/StoreProfilePage/StoreProfilePage.integration.test.tsx` (fake datasources, `MemoryRouter`): guest render with no `Authorization`; h1/title; contacts hidden when null; services rows; signed-in Agendar → booking URL; guest Agendar → dialog, URL unchanged, "Entrar" state `from`, Esc (manual `cancel`) returns focus to Agendar; not found + "Voltar para Explorar"; services empty / offers false (0 services requests); error + retry; cache hit = 0 requests.
- `components/ServiceRow.test.tsx`, `StoreContacts.test.tsx`: accessible names, `target`/hidden "(abre em nova aba)", no `target` on `tel:`.
- Narrow viewport: CSS-module assertion that the base rules are a single column with Agendar under the text, and that the 768/1024 blocks hold the row grid, the `380px` aside grid and the 2-column contacts.
- `navigation/return-path.test.ts`: `/lojas/<id>` and `/lojas/<id>/agendar?servico=x` accepted, `/lojas/<id>/x` rejected. `RootRouter.test.tsx`: booking placeholder behind `RequireAccount`.

## Risks
- WC-003 must land first (keys, paths, `StoreIcon`, address helper, store data layer). If names differ there, follow the code.
- The booking placeholder ships in production until WC-005 (the user sees "Em breve" after Agendar).
- `onBook` + `preventDefault` on a link: modifier-clicks (Ctrl/⌘/middle) must keep the native behaviour, so skip `preventDefault` when `event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0`.

## Assumptions
- A1: The id is in the URL (`/lojas/:storeId`), not the design's slug (the API has no slug).
- A2: Sizes show "Todos os portes" (design + existing `ALL_PET_SIZES_LABEL`) instead of mobile's "nothing when all"; partial sizes show "Porte: pequeno e médio" (task wording).
- A3: The booking link carries only `?servico=<id>` and no state. WC-005 rebuilds the service from the store's services list (it must survive a reload anyway), so `toBookingService` is not ported here.
- A4: The cover sits under the `h1` (the `Page` owns the `h1` at the top) instead of above the name as in the design. The service description is not shown in the row (mobile list parity).
- A5: The services list uses a "Mostrar mais serviços" button (mobile infinite scroll → explicit button) and no page in the URL.
- A6: `400 MALFORMED_REQUEST` on the profile is treated as "store not available" (typed/old URL), without invalidating lists.
- A7: Profile and services data stay in `modules/stores` (no `modules/services` on the web yet). WC-005 has its own datasource (modules do not import each other).

## Blocking questions
