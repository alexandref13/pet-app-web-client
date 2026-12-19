# QA — WC-003 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (156 files, 1792 tests) · build ✅ (main JS 457 kB, stores chunk 7.3 kB) · browser pending (orchestrator)

## Acceptance criteria
- [x] `/explorar` in `SiteLayout`, h1 "Explorar", `GET /stores?offers=services&page=0&size=20`, no `q`, guest without `Authorization` — guest inventory test (cold boot) + datasource read
- [x] StoreCard in `ul`, cover/placeholder, name, address line or "Endereço não informado", whole card one link to `/lojas/<id>` — `ExplorePage.integration.test.tsx`, `StoreCard.test.tsx`, code read
- [x] Search: 300 ms / Enter, trimmed `busca`, replace, page reset, `q` sent, clear removes `busca` — `use-explore.ts`, controller + integration tests
- [x] Paging: `pagina` 1-based push, `page=n-1`, previous page kept, focus on status — `use-explore.ts`, `ExplorePage.tsx`, integration test
- [x] URL → field/list/pager; invalid `pagina`→1, trim, 120 cut, unknown params dropped (canonical replace effect) — `explore-params.ts`, `ExplorePage.tsx`, tests
- [x] `pagina` past the end → last page / page 1, no empty flash — `isOutOfRange` in `use-explore.ts`, tests
- [x] Polite status "N lojas"/"1 loja"/"para “termo”", changes only when a new result is applied — `summary` state in `use-explore.ts`
- [x] Empty and search-empty states with "Limpar busca" and focus to the field — `ExplorePage.tsx`, test
- [x] First-load error = ErrorState + retry; page-change failure keeps previous page + error + retry — `isUpdateError` logic (placeholder disappears on error, `shown` fallback; on retry status goes back to pending and placeholder returns), tests
- [x] Cache < 5 min = 0 requests — `FRESHNESS.catalog`, integration test
- [x] Layout 1/2 columns, `280px` column ≥ 1024, 44 px clear target, long text wraps (`min-width:0`, `overflow-wrap`), no overflow at 320 by CSS reading (CSS-module assertions; real viewport: browser pending)
- [x] Header search ≥ 1024: submit → `/explorar?busca=` (empty → `/explorar`), not rendered on `/explorar`, `.links + .accountList` pushes the account right only when the slot is empty — `SiteHeader.test.tsx`, CSS read
- [x] a11y: one h1, `role="search"` + labelled `type="search"`, `ul` cards, global `:focus-visible`, `alt=""` images, clear button named "Limpar busca"
- [x] lint / typecheck / test / build green

## Required fixes
None.

## Important
None.

## Suggestions
- 🟢 `ExplorePage.tsx` search-empty state: the icon button "Limpar busca" (`StoreSearch.tsx`) and the EmptyState button "Limpar busca" are visible together with the same name. The spec asks for both, so this is accepted; consider `aria-describedby` or a different name for one of them later.
- 🟢 `src/navigation/RootRouter.tsx` lazy chunk deviates from spec A5 (eager) but is correct: guest still makes exactly 1 request, JS stays under 500 kB, and WC-004 can join the same chunk.
- 🟢 `use-explore.ts` on a failed term change shows the previous term's list with the previous summary; acceptable, but WC-004+ should not copy it as-is.

## Deviations judged
- New tokens (`--store-cover-height`, `--store-cover-icon-size`, `--filters-width`): OK; `image-sizes.test.ts` keeps TS and CSS aligned.
- `.links + .accountList` rule in `SiteNav.module.css`: OK; valid in the ≥ 1024 block only, and does not match when the form sits between them.
- Search icon on the right and icon-only clear button with `aria-label` and 44 px target: OK.
- Failed page change handling: OK, covered by controller and integration tests.
- Lazy chunk: OK (see above).

## Learnings for context
- `/explorar` is the only guest route with a request (exactly 1 `GET /stores`, no `Authorization`) — `src/test/navigation/request-inventory-guest.test.tsx`
- Explore state is the URL (`busca`/`pagina`), canonicalised by `ExplorePage` with replace; the controller never imports React Router — `src/modules/stores/presentation/pages/ExplorePage/ExplorePage.tsx`
- Stores pages are in a lazy chunk `stores-pages.ts` that WC-004 reuses — `src/modules/stores/stores-pages.ts`
- `StoreCard` (`name`, `imageUrl`, `addressLabel`, `to`, `headingLevel`) and `storesKeys.detail(id)`, `paths.storeProfile`/`storeProfilePath` are ready for WC-004 — `src/shared/components/StoreCard/StoreCard.tsx`, `src/modules/stores/data/queries/stores-keys.ts`
- Header search is a real form (`HeaderSearch`), hidden on `/explorar` via `useMatch` — `src/navigation/SiteLayout/SiteHeader.tsx`
