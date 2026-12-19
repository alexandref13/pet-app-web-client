# WC-012 — Home (Início): next appointment, pets summary, shortcuts and store showcase

## Goal
Make the provisional Início (`/`, design frame 02, mobile `modules/home` MOB-007/033/034) a real Home. Signed in: greeting with name and photo, next appointment, pets summary, shortcuts and a store showcase. Guest: generic greeting, compact LoginPrompt, shortcuts (account ones open the prompt) and the showcase. Every block reads a query another page already owns, so the Home adds no requests of its own.
**Run order:** WC-005 → WC-017 → **WC-007 → WC-012** (needs `appointmentsKeys`, `toAppointment`, `appointmentDetailPath`, the upcoming infinite query and the detail list seed).

## Acceptance criteria
- [ ] **Hero, signed in:** decorative `Avatar` (md, photo or initials), then "Olá, <first name>!", the headline, then the email notice (unchanged). While `/me` is pending: "Olá!" with no avatar, and the rest of the page still renders (no page `Loading`). If `/me` fails with no data, a compact `ErrorState` in the hero retries only `/me`. The visually hidden h1 "Início" stays the first heading.
- [ ] **Hero search** (every width): `form role="search"` "Buscar pet shop". Submitting goes to `/explorar?busca=<term>` (trimmed, ≤ `MAX_SEARCH_LENGTH`; blank → `/explorar`). From 768 the submit button also shows the text "Buscar". The header search is not rendered on `/` (one search field per screen, as on `/explorar`).
- [ ] **Next appointment (signed in):** h2 "Próximo agendamento", showing the first item of page 0 of the shared upcoming list (`appointmentsKeys.list('upcoming')`). The card has a `StatusBadge` (`statusLabel`/`statusTone` → "Agendado"), "<Serviço> · <Pet>", "<Loja>" (plus " · com <Profissional>" when there is one), "Sáb, 5 dez" and "10:30" (São Paulo time), and a `ButtonLink` "Ver detalhes" (hidden suffix " do agendamento") → `appointmentDetailPath(id)`. With a fresh list, the detail opens with 0 requests (WC-007 seed).
- [ ] **Next appointment states:** first load → `Loading` "Carregando próximo agendamento". Empty → "Nenhum agendamento marcado" / "Agende banho, tosa e outros serviços para seu pet." + `ButtonLink` "Explorar lojas" (→ `/explorar`). Error with no data → `ErrorState` + retry (only this query). A failed background refetch keeps the card.
- [ ] **Pets summary (signed in):** h2 "Meus pets" + link "Gerenciar" (hidden " pets") → `/pets`. A count line ("Você tem 1 pet cadastrado" / "Você tem N pets cadastrados"), then the first 3 pets in API order as row links (avatar, name, "<Raça> · <Porte>") → `buildPetPath(id)`. No pets → "Você ainda não cadastrou pets" + `ButtonLink` "Cadastrar pet" → `/pets/novo`. Loading "Carregando pets". Error with no data → `ErrorState` + retry.
- [ ] **Shortcuts:** h2 "Atalhos" + `ul` of 4 links, each with a decorative icon tile, label and description, in this order: "Meus pets"/"Veja e edite seus pets" → `/pets`; "Cadastrar pet"/"Adicione um novo pet" → `/pets/novo`; "Agenda"/"Seus agendamentos" → `/agenda`; "Explorar"/"Lojas e serviços" → `/explorar`.
- [ ] **Guest shortcuts:** a plain click (or Enter) on Meus pets / Cadastrar pet / Agenda does not navigate. It focuses the link and opens `LoginPromptDialog` (`useAccountGate`, reasons `pets`/`petForm`/`agenda`), and the URL stays the same. Esc or "Agora não" returns focus to the shortcut. "Entrar" → login → back to `/` (action not resumed, MOB-033 A2). Ctrl/⌘/Shift/Alt/middle clicks follow the href. "Explorar" is always a plain link.
- [ ] **Showcase (everyone):** h2 "Pet shops" + link "Ver todos" (hidden " os pet shops") → `/explorar`. Then a `ul` with the first 6 stores of Explorar's first page (`storesKeys.list({ offer: 'services', q: '', page: 0 })`) as `StoreCard` (`headingLevel={3}`, `storeProfilePath(id)`). Loading "Carregando lojas". Empty → "Nenhuma loja com serviços por enquanto.". Error with no data → `ErrorState` + retry.
- [ ] **Guest Home:** hero ("Olá!", headline, the one-time session-expired notice), compact `LoginPrompt` (unchanged), shortcuts, showcase. No next appointment or pets section. Booting at `/` makes exactly 1 request, `GET /stores?offers=services&page=0&size=20`, with no `Authorization`. Opening Explorar afterwards makes 0 requests.
- [ ] **Signed-in requests:** booting at `/` makes exactly `GET /me`, `GET /me/pets`, `GET /me/appointments?scope=upcoming&page=0&size=20` and `GET /stores?offers=services&page=0&size=20` (any order). Visiting Explorar, Agenda, Pets and back to Início within 30 s makes 0 new requests. Guests never request `/me*`.
- [ ] **Independence:** each section loads, fails and retries on its own, and one failure never hides another section. Signing out on the Home unmounts the account sections, with 0 requests afterwards.
- [ ] **Layout (mobile-first):** the base is one column in DOM order: hero → (guest prompt) → next appointment → pets → shortcuts (2-column grid) → showcase. From 768: next appointment | pets side by side, shortcuts in 4 columns, showcase full width. 1200 caps the width (`Page`). The showcase is a horizontal row that scrolls inside its own list. At 320 px and at 200% zoom the page has no horizontal scroll and nothing is clipped. All targets are ≥ 44×44 under 768, and Tab order = visual order.
- [ ] lint, typecheck, test, build green. Initial JS ≤ 500 kB (`dist/index.html`).

## Scope
**In:** the sections above, the hero search, moving shared code up to `src/data`/`src/shared` (`docs/arquitetura.md`: a module doesn't import another's internals), request inventories.
**Out (design without API):** service chips "O que o seu pet precisa?" (no service-type filter on `GET /stores`), location "Pinheiros · trocar", "perto de você"/distance, rating, opening hours, "a partir de R$", favourite heart, "Confirmado" badge (status is `SCHEDULED` → "Agendado"), pet age ("4 anos"), promotions. Also out: the ≥ 1024 main + aside layout (A4), time-of-day greeting.

## Context used
- `ctx-convencoes`: one owner per query, `FRESHNESS`, `isError` only without data, links by prop, no cross-module imports, exported copy, CSS-module narrow checks. `ctx-dominio`: São Paulo time, guest = no `/me`. `ctx-feature-layout-theme`: `Page` hero, breakpoints, tokens. `ctx-projeto`: 500 kB ceiling.
- PENDENTES: WC-016 (`useAccountGate`/`LoginPromptDialog`, disabled query is `pending`, `/` returnable), WC-003 (`StoreCard`, `storesKeys`, `HeaderSearch`, guest inventory), WC-004 (focus-then-prompt), WC-008/009 (`ButtonLink` hidden suffix, `Avatar`, `nameInitials`).
- Specs WC-007 (upcoming infinite query, list seed, `FRESHNESS.live`), WC-017 (`appointmentsKeys`, `toAppointment`, `appointmentDetailPath`, status labels, short date). Mobile `use-home.ts`, `greeting.ts` (`petCountLabel`), shortcut copy. Design `screens-a.html:37-91`.

## Files
| Action | Path | What |
|---|---|---|
| move | `modules/stores/data/{datasource,dtos,models,repository}/*` + `queries/{stores-keys,use-stores-query}.ts` → `src/data/…` | like the pets data layer. The profile/services hooks stay in the module |
| move | `toStoreCardView`, `StoreCardView`, `ADDRESS_NOT_INFORMED` → `src/shared/utils/store-card-view.ts` | `resultsSummary` stays |
| move | `appointmentsKeys`, `Appointment` model/DTO, `/me/appointments*` datasource + repository, `use-appointments-infinite-query.ts` → `src/data/…` | availability, professionals, list cache and cancel stay in the module (split the keys file if needed) |
| move | `statusLabel`, `statusTone`, short date/time labels → `src/shared/utils/appointment-labels.ts` | 2nd user |
| create | `src/shared/helpers/is-plain-left-click.ts` | replaces the copies in `StoreProfilePage.tsx` and `use-account-requirements-checklist.ts` |
| create | `src/navigation/ExploreSearchForm/*` | extracted `HeaderSearch` (`variant: 'header' \| 'hero'`). `SiteHeader` drops the slot on `/` and `/explorar` |
| edit | `modules/home/controllers/use-home.ts` | greeting/avatar, `/me` non-blocking, session notice kept |
| create | `modules/home/controllers/{use-next-appointment,use-pets-summary,use-store-showcase}.ts` | one controller per section |
| create | `modules/home/service/{home-copy,next-appointment-view,pets-summary-view,home-shortcuts}.ts` | copy, pure views, shortcut list (path + guest reason) |
| create | `modules/home/presentation/components/{NextAppointmentCard,PetsSummaryCard,HomeShortcuts,StoreShowcase}/*`; edit `HomePage.{tsx,module.css}` | presentational + grid |
| edit/create | `src/test/**` mirrors of the moves, `src/test/modules/home/**`, `src/test/navigation/request-inventory-{guest,signed-in}.test.tsx` | see tests |

## Solution design
- **Shared caches:** the section controllers call the owner hooks with identical params: `useAppointmentsInfiniteQuery('upcoming')` (size 20, `FRESHNESS.live`), `usePetsQuery()` and `useStoresQuery({ offer: 'services', q: '', page: 0 })`. Never `useQuery` on an infinite key or a smaller `size`, which would create a second entry and an extra request.
- **Guests:** `HomePage` mounts the next-appointment and pets sections only when signed in, so their hooks never run for guests.
- **Next appointment** = `pages[0].items[0]` (API: ascending, not started). The view composes `appointment-labels`, and the copy lives in `home-copy.ts`.
- **Guest shortcut click:** the WC-004 pattern (`isPlainLeftClick` → `preventDefault`, `currentTarget.focus()`, `requireAccount(reason, () => navigate(to))`), with one `<LoginPromptDialog {...dialogProps} />`.
- **CSS:** the body is a grid, and every grid/flex child has `min-width: 0` (the rule against overflow at 320). Showcase: `ul` flex, `overflow-x: auto`, `scroll-snap-type: x mandatory`, `overscroll-behavior-x: contain`, items `flex: 0 0 min(80%, 280px)`. `@media (min-width: 768px)` adds the 2-column cards and the 4 shortcut columns. Tokens and `breakpoints.ts` literals only, with `--icon-tile-size` for the tiles.
- **A11y:** each section is a `section aria-labelledby` its h2, with lists as `ul`. Icons and avatars are `aria-hidden`. Hidden suffixes keep the visible text first (WCAG 2.5.3). No live region on first load; `ErrorState` already uses `role="alert"`.

## Consumed API contract
| Method | Route | Auth | Request | Success | Errors |
|---|---|---|---|---|---|
| GET | `/me` | Bearer | — | 200 User (`name`, `photo_url`, `email_verified`) | 401 (session flow) |
| GET | `/me/appointments` (`appointments.md`) | Bearer | `scope=upcoming&page=0&size=20` | 200 `{items, page, size, total_items, total_pages}`; `SCHEDULED`, `starts_at >= now`, ascending | 400 `MALFORMED_REQUEST`, 422 (prevented) |
| GET | `/me/pets` (`pets.md`) | Bearer | — | 200 `PetResponse[]` by name (repository wraps in `{ items }`) | 401 |
| GET | `/stores` (`stores.md`) | public, no `Authorization` | `offers=services&page=0&size=20` | 200 page of `{id, name, image_url, address}` by name | 400, 422 (prevented) |

## Implementation steps
1. Do the pure moves first (stores/appointments data, labels, `toStoreCardView`, `isPlainLeftClick`, search form) with their tests, and get everything green with no behaviour change (`git diff -M` shows renames).
2. Then the section controllers and views → components → `HomePage` + CSS → request inventories.

## Expected tests
- Pure: next-appointment view (with/without professional, São Paulo date across UTC midnight); `petCountLabel` 0/1/N; pets summary capped at 3 in API order; shortcut list (order, paths, reasons); `isPlainLeftClick`.
- `HomePage.integration.test.tsx` (fake datasources, fixed clock): all sections signed in; `/me` pending → "Olá!" with the sections visible; `/me` error → hero retry; per-section loading/empty/error/retry while the others stay; "Ver detalhes" → detail with 0 requests; pet rows, "Gerenciar", empty "Cadastrar pet"; showcase shows 6 of 20, links, empty, error.
- Guest: no account sections and no `/me`/pets/appointments calls; shortcut → dialog copy, same URL, Esc → focus back; Ctrl+click not intercepted; Explorar navigates; hero search → `/explorar?busca=…`; no header search on `/`.
- `request-inventory-guest`: boot at `/` = 1 `GET /stores?offers=services&page=0&size=20` without `Authorization`; the 5-tab walk still totals `['GET /stores']`. New `request-inventory-signed-in`: the 4 boot GETs, then the tab walk adds 0.
- Narrow viewport (CSS module): no multi-column card grid in the base; the 768 media has 2 columns + 4 shortcut columns; showcase `overflow-x: auto`; grid children `min-width: 0`.
- Update `HomePage.test.tsx`/`use-home.test.tsx` (the `/me` Loading case becomes non-blocking).

## Risks
- WC-005/017/007 names or file splits may differ once implemented: follow the code, but keep the same key and params.
- The moves touch WC-003/004/005/007 imports and tests: no behaviour change allowed in step 1.
- Home is eager, so the moved data and `StoreCard` enter the initial chunk. Measure against 500 kB; if it goes over, lazy-load the sections, not the page.
- A missing `min-width: 0` brings back page scroll at 320. Check in the browser at 320 and at 200% zoom.

## Assumptions
- A1: The greeting stays "Olá, <nome>!" (design + current code), not mobile's time-of-day greeting.
- A2: The avatar is decorative, not a link to Conta (the header already has Conta).
- A3: The next appointment is the first upcoming item. A start that passes within the 30 s cache window is tolerated (WC-007: the client never reclassifies).
- A4: No 1024 main + aside: the two columns start at 768 and keep DOM order (WCAG 1.3.2).
- A5: The showcase has 6 stores under the title "Pet shops" (no location data for "perto de você").
- A6: The hero search belongs to this task (frame 02, reuses `HeaderSearch`), and the header copy is hidden on `/`.
- A7: The pets summary uses the shared `GET /me/pets` (the design lists pets), not mobile's `/me.pet_ids` count.

## Blocking questions
