# WC-007 — Agenda: my appointments, detail and cancel

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** `appointments.md`
**Mobile reference:** MOB-012/028/031 — `MyAppointmentsScreen`, `AppointmentDetailScreen`; `ctx-feature-appointments` › "Status", "Cache". Design frames 09–10.

## Scope
- `/agenda`: Segmented "Próximos | Anteriores" (state in the URL), list items with date/time, store, service, pet, status badge. SCHEDULED in the past goes to Anteriores. Status: SCHEDULED, CANCELLED, **COMPLETED = "Concluído"** (MOB-031), unknown = "Status indisponível" (neutral, never cancellable). Guest → LoginPrompt. Empty state with "Explorar lojas".
- `/agenda/:id`: all fields + "Sua observação" (only with text); store link to its profile; **Cancelar** only when SCHEDULED and in the future, confirm in BottomSheet/Dialog; after cancel update caches as mobile. `APPOINTMENT_NOT_FOUND` → "Agendamento não encontrado." and invalidate lists once. Detail seeded from a fresh list.
- Layout: list 1 column < 768; ≥ 1024 list + detail can sit side by side if the design shows it (otherwise centered column).

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Tabs, statuses, cancel and not-found covered (tests, fixed clock)
- [ ] lint, typecheck, test, build green
