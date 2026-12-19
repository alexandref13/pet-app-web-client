# WC-011 — Optional address on sign-up

**Type:** code · **Mode:** quick (`--rapido`) · **Risk:** normal · **Backend:** `POST /users` with `address`
**Mobile reference:** MOB-016/003 — `RegisterForm` + `AddressFields`; `ctx-feature-auth-screens` (switch `hasAddress`).

## Scope
- On Criar conta, after birth date: toggle "Adicionar endereço"; on → address fields (ZIP lookup like the dashboard, UF select); off → `address: null`. Reuse the address fields built in WC-009.
- Field order and validations as mobile; 422 to fields.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Sign-up with and without address (tests); fields fit at 320
- [ ] lint, typecheck, test, build green
