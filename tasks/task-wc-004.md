# WC-004 — Store profile with services and contacts

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** `GET /stores/{id}`, `GET /stores/{id}/services` (public, API-017)
**Mobile reference:** MOB-017 — `StoreProfileScreen`, `StoreContacts`, `StoreServicesPanel`; `ctx-feature-stores` › "Regras de dados". Design frame 04 "Perfil da loja".

## Scope
- `/lojas/:id` (the API uses ids; the design's slug is not in the contract — use the id and record it).
- Header: photo, name, address one line; contacts only when filled: Ligar `tel:+55…`, WhatsApp `https://wa.me/55…`, Instagram/TikTok "@handle", Facebook/Site with display URL (lenient parsing like mobile: invalid → hidden).
- Services list (v1 = services only; products are out of v1): `ServiceRow` with name, duration, price, accepted pet sizes ("Porte: pequeno e médio"; absent = all), button **Agendar** → booking route (WC-005) or LoginPrompt for guests.
- `404 STORE_NOT_FOUND` → "Esta loja não está mais disponível." + back to Explorar, invalidate lists once. Cached profile + failing refetch keeps the profile.
- Layout: single column < 768; ≥ 1024 contacts/address in a side column.
- Cache `catalog`; document title = store name.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Profile, contacts, services and 404 covered by tests; guest can see it
- [ ] lint, typecheck, test, build green
