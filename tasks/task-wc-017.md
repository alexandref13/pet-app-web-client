# WC-017 — Booking, step 3: confirm with note → confirmed

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** `POST /me/appointments` (`appointments.md`, `customer-notes.md`)
**Mobile reference:** MOB-012/018/021/022/030 — `BookingConfirmScreen`, `BookingSuccessScreen`, `use-booking-confirm.ts`; `ctx-feature-appointments` › "Confirmar", "Observação". Design frames 07–08.

## Scope
- Step 3 summary: store, service, pet, professional ("Com Carla"; no line for none), date/time, price; optional note "Observações para a loja (opcional)" ≤ 500 with counter (trim → null, key only with text); the draft survives going back.
- Submit guarded against double click. Error order (as mobile): 403 requirements → WC-006 checklist; 409 `PET_SCHEDULE_CONFLICT` → message + "Escolher outro horário" / "Ver agendamento"; 409 `SLOT_UNAVAILABLE` → invalidate availability and back to step 2 with notice; 404 `PROFESSIONAL_NOT_FOUND` → back to step 1 professional; 422 `PET_SIZE_NOT_ACCEPTED` → back to step 1 with the size notice; 422 `customer_note` → field error; 404 service/store/pet → messages with way back; network/timeout → "Confira em Agenda" + invalidate; 429/503 → retry.
- Success → `/agenda/:id/confirmado` (frame 08): summary + "Ver na agenda" / "Voltar ao início"; set detail cache, invalidate lists and availability.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Every error branch above tested in order; note rules tested
- [ ] lint, typecheck, test, build green
