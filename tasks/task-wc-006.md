# WC-006 — Account requirements checklist before booking

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** `403 ACCOUNT_REQUIREMENTS_NOT_MET` (`errors.md`)
**Mobile reference:** MOB-014/025 — `AccountRequirementsScreen`, `account-requirements.ts`; `ctx-feature-account` › "Checklist". Design frame 12 "Pendências". User rule: **show everything missing at once**.

## Scope
- Reusable checklist (BottomSheet < 768 → Dialog ≥ 768) for action `booking` = verified e-mail + at least one pet; computed from `/me` before starting, and from the 403 `details` on confirm (`requirementsFromApiError` → items + others).
- Rows: pending = button (e-mail → `/confirmar-email` without resending; pet → `/pets/novo`), done = "Pronto"; server-only items = message, never "Pronto".
- Coming back to the booking after fixing an item revalidates `/me` once and returns to the checklist; "Continuar" only when all done, keeping the user's selection (service, store, step state).
- `/me` unavailable without data → FormAlert + "Recarregar dados".
- Built so WC-005 calls it from "Agendar" and from the confirm 403.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] All items shown at once; return flow keeps the selection (tests)
- [ ] Sheet on phone, dialog from 768, focus trapped and returned
- [ ] lint, typecheck, test, build green
