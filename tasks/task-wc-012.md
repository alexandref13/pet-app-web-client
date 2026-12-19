# WC-012 — Home: upcoming appointment, pets summary and store showcase

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** existing endpoints only
**Mobile reference:** `../mobile/src/modules/home` (greeting, pets summary, shortcuts, guest LoginPrompt). Design frame 02 "Início".

## Scope
- Signed in: greeting with name/photo, pets summary, **next appointment** card (from the upcoming list, link to detail), shortcuts (Meus pets, Cadastrar pet, Agenda, Explorar), store showcase (first stores from Explorar's query, link to profile).
- Guest: generic greeting, compact LoginPrompt, showcase still visible; account shortcuts open the prompt.
- No data the API does not have (no fake promotions). Reuse queries/caches from WC-003/007/008.
- Layout: single column < 768; ≥ 768 two columns of cards; showcase as a horizontal row that never causes page horizontal scroll.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Signed-in and guest Home covered (tests); no extra requests beyond the shared queries
- [ ] lint, typecheck, test, build green
