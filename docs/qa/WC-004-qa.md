# QA — WC-004 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (164 files, 1946 tests) · build ✅ · browser pending (orchestrator checks it; layout verified by reading CSS and by the CSS-module assertions)

## Acceptance criteria
- [x] Public page in `SiteLayout`, `GET /stores/<id>` then services only when `offers.services`; title "Loja" / name; `Loading` "Carregando loja" — `StoreProfilePage.integration.test.tsx` (guest render, loading) + `request-inventory-guest.test.tsx` (no `Authorization` on both requests).
- [x] Cover `alt=""`, placeholder on null/failed load, one-line address or "Endereço não informado" — `StoreCover.tsx`, `addressFullLine`, integration tests.
- [x] Contacts: order, `tel:+55`, `wa.me/55`, lenient parsing in the mapper (phone regex, http(s) only, handle required), new-tab hint, `tel:` same tab, list not rendered when empty — `stores-repository.ts`, `store-profile-formatters.ts`, `StoreContacts.tsx` + tests.
- [x] Service rows (thumbnail, `h3`, "Tipo · duração", `formatCents`, sizes label) — `service-formatters.ts`, `ServiceRow.tsx` + tests.
- [x] "Mostrar mais serviços": append, dedupe, `aria-busy`, hidden on last page, inline error + "Tentar novamente" keeping rows — integration tests (3 cases) and `use-store-services.test.tsx`.
- [x] Signed-in Agendar navigates to `bookingPath` (placeholder behind `RequireAccount`) — integration test, `RootRouter.test.tsx`.
- [x] Guest Agendar opens the dialog without changing the URL; "Entrar" carries `{ from: '/lojas/<id>' }`; Esc and "Agora não" return focus to Agendar — integration tests (Esc through a manual `cancel` event).
- [x] Agendar is an `<a href>` named "Agendar <service>" (label-in-name); modified clicks (ctrl/meta/shift/alt/non-primary) are left to the browser — tests.
- [x] `offers.services: false` and `items: []` give the same EmptyState, with 0 services requests in the first case — tests.
- [x] 404 `STORE_NOT_FOUND` / 400 `MALFORMED_REQUEST`: "Loja indisponível", message, "Voltar para Explorar"; lists invalidated once and only on 404; services 404 stays in the services section — `use-store-profile.ts:22-35` + tests.
- [x] Cached data survives a failing refetch; first-load failure shows `ErrorState`; a services failure stays in its section; cache hit makes 0 requests — tests.
- [x] Layout: mobile-first, `min-width` queries at 768/1024 only, 1 column below 1024, contacts 1 col → 2 cols (768–1023) → 1 col in the card, `minmax(0,1fr) 380px` grid, row button under the text (44 px from `Button`) then at the right from 768; `break-word` and `min-width: 0` on text — read in the three CSS modules and asserted by CSS-module tests. Browser at 320 px / 200% zoom: pending.
- [x] A11y: one `h1`, `section` labelled by `h2` (visually hidden below 1024, visible in the card), lists, `aria-hidden` icons, persistent `role="status"` with "N serviços".
- [x] `/lojas/<id>` and `/lojas/<id>/agendar` in `RETURNABLE_PATTERNS` — `return-path.test.ts`.
- [x] lint, typecheck, test and build are green.

## Judgement of the declared deviations
1. **Button honours a caller `aria-busy`** (`Button.tsx`): accepted. Additive, the old `isLoading` behaviour is unchanged, and it is tested in `Button.test.tsx`. "Mostrar mais" with `aria-busy` + `aria-disabled` keeps the focus. Safe because `loadMore`/`retryLoadMore` ignore calls while `isFetching`.
2. **Single load-more button that becomes "Tentar novamente" with a `role="alert"` message above it**: accepted. It meets the criterion (rows kept, inline error, retry) and keeps the focus on the same node.
3. **Extra focus handling**: accepted. The not-found heading is focused only when the focus was lost. Focus moves to the first new row only if the button disappeared with the focus. `onBook` focuses the link before opening the dialog (Safari), so Esc returns the focus correctly. All three are covered by tests.
4. **Smaller deviations**: accepted. `MapPinIcon` is reused, the cover is its own component, altKey is skipped, the services 404 also offers "Voltar para Explorar", and the `composes: visually-hidden from global` override in the 1024 block resets every property of the global rule (position, size, margin, overflow, clip, white-space). `N serviços` counts loaded rows, as the spec's "updated only when a page is applied" implies.

## Required fixes
None.

## Important
- 🟡 `src/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.module.css:99-101` (1024 block, `grid-template-areas: 'cover info' 'services info'`) — the `info` card spans two `auto` rows. When the card is taller than cover + services (for example 6 contacts and an empty or short service list), the grid spreads the extra height across both rows. That opens a visible gap between the cover and the services. → Add `grid-template-rows: auto 1fr;` in the same block so the services row absorbs the surplus. Confirm in the browser with 4 or more contacts and 0 or 1 services.

## Suggestions
- 🟢 `src/modules/stores/presentation/components/ServiceRow/ServiceRow.tsx:21,34,49` — the `bookRef` prop has no caller (the page finds the link through `querySelector('a')`). Remove it, or use it for the focus handling.
- 🟢 `src/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.tsx` (`servicesListRef.current?.children[firstNew]?.querySelector('a')`) — this depends on the DOM shape of the row. Prefer an `id` or `data-` marker on the first new row if `ServiceRow` changes.
- 🟢 The "N serviços" announcement counts loaded rows, so "20 serviços" after page 1 of 3 may read as the total. Consider "Mostrando N serviços" (product call; the spec text is followed today).

## Learnings for context
- The Button honours a caller `aria-busy` and `aria-disabled` (busy without `disabled`, so the focus stays) — `src/shared/components/Button/Button.tsx`, `src/test/shared/components/Button/Button.test.tsx`.
- `storesKeys.services(id)` sits under `storesKeys.detail(id)`, and `lists()` invalidation does not touch it — `src/modules/stores/data/queries/stores-keys.ts`.
- The guest request inventory now includes `/lojas/<id>` (profile + page 0 of services, no `Authorization`) and the booking placeholder — `src/test/navigation/request-inventory-guest.test.tsx`.
- Layout assertions read the CSS Modules as text (`base()`/`media()` helpers) — `src/test/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.integration.test.tsx`.
- `.visually-hidden` is overridden at 1024 with the `.info .infoTitle` selector (two classes beat the global one) — `StoreProfilePage.module.css`.
