# WC-005 — Booking, steps 1–2: pet and professional → date and time

**Type:** code · **Mode:** full · **Risk:** normal · **Backend:** `services.md`, `professionals.md`, `schedule.md`/availability, `appointments.md`
**Mobile reference:** MOB-012/018/021/030 — `PetPickerScreen`, `BookingProfessional`, `BookingDate`, `BookingTime`; `../mobile/.claude/skills/ctx-feature-appointments/SKILL.md`. Design frames 05–06.

## Scope
- Route `/lojas/:id/agendar?servico=&passo=` — the **same route and 3 steps at every width**; only layout changes. Focused flow: < 768 no tab bar, top bar (back / "Passo N de 3" / close) and a **sticky ActionBar** (total + Continuar); ≥ 1024 a 380 px summary column on the right carries Continuar and the sticky bar disappears.
- Entry: "Agendar" on the store profile → guest prompt (WC-016) → requirements checklist (WC-006) → step 1.
- **Step 1 — pet and professional:** pets of the user (cards in a grid, 2–4 columns by width); pets whose size is not in `accepted_sizes` are disabled with the reason (absent/null = all sizes; `[]` = invalid response); no compatible pet → empty state with "Cadastrar pet". Professional gate as mobile `resolveProfessionalStep`: OFF/failure → skip (none); ON with 1 → auto-chosen; 0 or 2+ → choose, "Sem preferência" only with 2+.
- **Step 2 — date and time:** `DayPicker` (chips, "Sem horários" when empty) + `SlotGrid`; availability `from..from+59` in pages of 15, America/Sao_Paulo fixed UTC−03:00 (`sao-paulo-time.ts`); hide slots that overlap the pet's own upcoming appointments (`[start, end)`, only SCHEDULED; agenda error → no filter).
- Step state in the URL (`passo`) + store for selections; reload keeps what can be rebuilt, otherwise back to step 1.
- Shared components created here from the design: Stepper, ActionBar, Chip, DayPicker, SlotGrid, BottomSheet (if not done in WC-006).

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.
- SlotGrid/DayPicker columns change by width (≥ 2 at 320); chips are 44 px tall on phones.

## Acceptance criteria
- [ ] Steps 1–2 with size rule, professional gate, pet-conflict filter (tests with mocked HTTP and fixed clock)
- [ ] Sticky bar < 1024, summary column ≥ 1024; back/forward between steps works
- [ ] lint, typecheck, test, build green
