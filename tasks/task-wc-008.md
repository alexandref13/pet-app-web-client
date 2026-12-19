# WC-008 — My pets: list, detail, create / edit / delete with photo

**Type:** code · **Mode:** full · **Risk:** normal (personal data limited to pet) · **Backend:** `../backend/docs/api/pets.md`, `images.md`
**Mobile reference:** MOB-005/007/008/026/032 — `../mobile/src/modules/pets`; rules in `../mobile/.claude/skills/ctx-feature-pets/SKILL.md`. Design frame 11 "Meus pets".

## Scope (same rules as mobile)
- Routes: `/pets` (list), `/pets/novo`, `/pets/:id` (detail), `/pets/:id/editar`. Guest → LoginPrompt (WC-016).
- List: photo/initials, name, species/breed, size. Empty state with "Cadastrar pet". Grid: 1 column < 768, 2 columns ≥ 768, 3 ≥ 1200 if the design allows.
- Form: name and breed 1–60 after trim; size and sex required; tri-state fields ("Sim / Não / Não informado" ↔ `true/false/null`, new pet starts "Não informado"); care notes ≤ 500 with "N/500" counter; PUT sends all 7 keys (empty optional = `null`). Prefill only once per pet id (background refetch does not reset the form).
- Photo only in the form (`PhotoField` + `saveWithPhoto` already in the project): draft uploaded on save; rejected image (422 `IMAGE_REJECTED`) and 503 `IMAGE_MODERATION_UNAVAILABLE`/`SERVICE_UNAVAILABLE` → fixed pt-BR messages (MOB-032), draft kept; `PET_NOT_FOUND` after upload → delete the uploaded image.
- Delete with ConfirmDialog; `409 PET_HAS_APPOINTMENTS` → show the API message.
- Cache like mobile MOB-026: list/detail `profile` policy; detail seeded from a fresh list; create → set detail + invalidate list and `/me`; update → set detail, replace row; delete → remove row, invalidate `/me`; only-seed + 404 → "Pet não encontrado."
- After save: create → list; edit → detail; delete or 404 → list.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] CRUD + photo working with every error above (tests with mocked HTTP)
- [ ] Form usable at 320 px (segmented controls wrap, no overflow); grid columns per width
- [ ] lint, typecheck, test, build green
