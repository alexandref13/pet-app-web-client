# WC-012 QA report: Home (Início)

**Verdict: APPROVED** (round 1). No 🔴. Two 🟡 and three 🟢. Browser checks are pending (see below).

## Validations
- `yarn lint` ✅ · `yarn typecheck` ✅ · `yarn vitest run` (whole suite) ✅ 214 files / 2573 tests · `yarn build` ✅ (no source maps).
- Bundle: main JS 467.25 kB → 493.51 kB (+26.3 kB, ceiling 500 kB). I built HEAD in a scratch copy (`git archive`, working tree untouched) to compare chunks.

## Acceptance criteria
- [x] Hero signed in (avatar, "Olá, <name>!", `/me` pending shows "Olá!" with no page Loading, `/me` error shows a compact ErrorState that retries only `/me`, h1 hidden) — `HomePage.test.tsx`, `use-home.ts`.
- [x] Hero search (`ExploreSearchForm variant="hero"`, trimmed term capped at `MAX_SEARCH_LENGTH`, no header search on `/` via `hasPageSearch` in `SiteHeader.tsx`).
- [x] Next appointment: card, labels, "Ver detalhes do agendamento" (hidden suffix after the visible text), detail opens with 0 requests (integration test), loading/empty/error/background-failure states.
- [x] Pets summary: count line, first 3 in API order, "Gerenciar pets", empty and error states.
- [x] Shortcuts: order, copy and paths. The guest sees the dialog without a URL change. Esc and "Agora não" return focus to the shortcut. Ctrl/⌘/Shift (and the other tested modifiers) are not intercepted.
- [x] Showcase: 6 of 20, `StoreCard` h3, "Ver todos os pet shops", empty and error states.
- [x] Guest Home: no `/me`, pets or appointments requests. Boot makes 1 `GET /stores?offers=services&page=0&size=20` with no `Authorization`, and Explorar afterwards makes 0 (`request-inventory-guest`).
- [x] Signed-in inventory: 4 GETs plus refresh at boot, and the Explorar/Agenda/Pets/Início walk makes 0 (`request-inventory-signed-in`). Each section uses the owner hook with identical params (`useAppointmentsInfiniteQuery('upcoming')`, `usePetsQuery()`, `useStoresQuery({offer:'services',q:'',page:0})`), so there are no extra cache entries.
- [x] Independence: the parametrised per-section error and retry test checks that only the failing section's datasource is called again.
- [x] CSS by reading the code and `HomePage.layout.test.ts` (jsdom does not apply CSS):
  - Base is one column. `min-width: 0` is on `.body`, `.cards`, `.hero` and every section.
  - Showcase `.row` is the only scroller (`overflow-x: auto`, snap, `overscroll-behavior-x: contain`, no negative margins). Shortcuts are 2 columns, then 4 from 768. Cards are 2 columns from 768.
  - 44 px targets: shortcut `min-height: var(--touch-target)`, section links, hero button 44×44, pet row.
- [ ] browser: pending. Still to check in the browser: no page scroll at 320 px and at 200% zoom, the 768 two-column layout, the focus ring on the end cards of the showcase, and the hero button at 320 px.
- [x] lint, typecheck, test and build are green. Initial JS is 493.5 kB, within the 500 kB ceiling.

## Declared deviations
1. **Logout on the Home makes `POST /auth/logout` plus 1 public `GET /stores`.** Accepted (🟢). `useClearCacheOnSessionEnd` clears the cache and the mounted showcase refetches the public first page. It carries no `Authorization` and never touches `/me*`, and the test pins both. Update the spec and ctx text ("0 requests afterwards" only holds for account routes).
2. **Icon-only 44 px "Buscar" button on a phone.** Accepted. Its accessible name is the real text "Buscar" (visually hidden below 768), so WCAG 2.5.3 holds. The text shows from 768.
3. **Capitalised size in the pet subtitle; only the EmptyState when there are no pets.** Accepted. The empty title "Você ainda não cadastrou pets" is the `petCountLabel(0)` text, so the copy is the same as the spec.

## Bundle growth (+26.3 kB main)
Chunk comparison, HEAD → now: main +26.3 kB, `stores-pages` −5.3 kB, `appointments-pages` −5.9 kB. That makes about 11 kB of code that **moved** from lazy chunks into main, and about 15 kB of net new eager code.
- The 11 kB is the stores data layer (datasource, DTO, repository, query), `StoreCard`, `toStoreCardView` and the appointment labels. The Home is eager and needs all of it. It cannot go back to a lazy chunk without making the landing route wait for a chunk.
- The rest is the Home itself (4 sections, `ExploreSearchForm`, copy and views). I found no eager import of a module internal that should be lazy. The only cross-module import is `ExploreSearchForm` → `modules/stores/service/explore-params`, which `SiteHeader` already had.
- Lazy-loading `HomePage` would mostly save its own ~15 kB, but the landing page would get a Suspense step and an extra request before the first paint. The spec's own risk note says to lazy the sections rather than the page. The sections share hooks that are already in main, so the saving would be small. I don't recommend it now.

## Findings
- 🟡 `dist/assets/index-*.js`: only 6.5 kB of headroom to 500 kB. The growth is justified (see above), but the next eager task will break the ceiling. Decide before WC-0xx: either every remaining task keeps new code in lazy chunks, or the ceiling is renegotiated. If it comes to that, split `AccountSections` (next appointment and pets) into a lazy chunk. Record the 493.5 kB baseline in `ctx-projeto`.
- 🟡 `src/test/modules/home/.../HomePage.integration.test.tsx:409-414`: modifier tests cover Ctrl, ⌘ and Shift. Add Alt and the middle button (`button: 1`), because `isPlainLeftClick` also checks them. There is no focus assertion after "Agora não" for a **signed-in** click on "Cadastrar pet"; only the happy-path navigation is covered.
- 🟢 `netlify.toml` is untracked and unrelated to WC-012. Do not include it in the WC-012 commit.
- 🟢 `NextAppointmentCard.tsx`: if the first upcoming item starts within the 30 s cache window, the card still shows it as "Agendado". This is accepted by spec A3, and the Agenda behaves the same way.
- 🟢 `src/navigation/ExploreSearchForm/ExploreSearchForm.tsx:4`: `navigation` imports `modules/stores/service/explore-params`. It was already so in `SiteHeader`, but `MAX_SEARCH_LENGTH` and `toExploreSearch` could move to `shared` on a later pass.

## Learnings for context
- Moves in WC-012 are bundle-neutral overall but main-heavy: the eager Home pulled the stores data layer and `StoreCard` into main, and `stores-pages`/`appointments-pages` each shrank by about 5–6 kB. Main is now 493.5 kB (6.5 kB left) — `dist/assets/index-*.js`.
- On Home, signing out refetches the mounted public showcase after `queryClient.clear()`: `POST /auth/logout` + 1 `GET /stores` without `Authorization`; account routes make 0 calls — `src/test/navigation/request-inventory-signed-in.test.tsx`.
- `isPlainLeftClick` (`src/shared/helpers/is-plain-left-click.ts`) no longer checks `defaultPrevented`; callers add `event.defaultPrevented ||` (`StoreProfilePage.tsx:71`, `use-account-requirements-checklist.ts:157`, `HomePage.tsx:64`).
- `ExploreSearchForm` (`src/navigation/ExploreSearchForm/`) has the `header` and `hero` variants. The submit button always holds the real "Buscar" text, visually hidden where it is icon-only. `SiteHeader` hides it on `/` and `/explorar` (`hasPageSearch`).
- `ButtonLink.labelSuffix` adds hidden screen-reader text in every width (`src/shared/components/ButtonLink/ButtonLink.tsx`). The showcase row width comes from the `--showcase-card-width` token.
