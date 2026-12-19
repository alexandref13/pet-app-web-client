# WC-003 — Explore: stores offering services, with service filter

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** `stores.md`, `services.md` (public)
**Mobile reference:** MOB-011/017/027 — `../mobile/src/modules/stores` StoreList, ServiceStoreList; `ctx-feature-stores`. Design frame 03 "Explorar" (`/explorar?servico=`).

## Scope
- `/explorar`: stores that offer services (`GET /stores?offers=services`, 20 per page, "Carregar mais" or infinite scroll — spec decides, accessible either way).
- Filter/search state **in the URL** (`?servico=`, `?q=` if the API supports it — check the contract, do not fake); back/forward restore it.
- `StoreCard` (new shared component from the design): photo 56+ / placeholder icon, name, "Bairro, Cidade/UF" or "Endereço não informado"; opens `/lojas/:id`.
- Layout: 1 column < 768, 2 columns ≥ 768, filter column 280 px on the left ≥ 1024 (filters collapse into a sheet/chips < 1024).
- Public for guests (WC-016). Cache `catalog` (5 min). Loading, empty and error states.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] List, paging, URL filters and states work (tests); guest can open it
- [ ] lint, typecheck, test, build green
