# QA — WC-005 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (188 files / 2243 tests) · build ✅ (`appointments-pages` chunk 43.7 kB, main 465 kB < 500 kB) · browser pending (orchestrator)

## Acceptance criteria
- [x] Gate first, latched after `ready` — `use-booking-flow.ts:106-110` (`hasBeenReady`); integration tests for checking/blocked/unavailable and "gate stays latched" (`BookingPage.integration.test.tsx:137-183`). Guests: `RequireAccount` does not mount the children, so no private query runs.
- [x] Missing/invalid/unknown `servico`, 400/`STORE_NOT_FOUND` → unavailable + "Voltar para a loja"; other failure → `ErrorState` + retry — `use-booking-flow.ts:70-76,288-292`, tests `:185-218`.
- [x] Step 1 pets: radios, size rule (`isPetSizeAccepted` in the options and again in `reconcileDraft`), reason via `aria-describedby`, hint only when not all sizes, "Cadastrar outro pet" round trip — code read and tests `:220-340`.
- [x] No compatible pet → `EmptyState` above the disabled cards.
- [x] Professional gate OFF/failure → none, ON+1 → chosen, ON+0 → empty, ON+2+ → "Sem preferência" first, nothing preselected (`professional-step.ts`, `booking-professional.ts`; tests `:253-292` use `it.each` for 1/OFF).
- [x] Incomplete Continuar → no navigation, focus on the first missing group with a linked message; complete → `passo=horario` push with `bookingFrom`.
- [x] Step 2 window: `from` = SP today fixed in `useState`; pages of 15 days up to `from+59` (`booking-window.ts`); auto-paging ≤ 4 GETs (tests `:366-390` count GETs); "Mostrar mais dias" with `aria-busy`, inline error + retry, hidden on the last page.
- [x] Pet conflicts: half-open `[start,end)`, only `SCHEDULED` of that pet, instants compared with `Date.parse` (offset-safe); agenda failure → no filter; counts use what remains; empty day = disabled "Sem horários".
- [x] DayPicker/SlotGrid semantics, auto-selected first free day (never the slot), Manhã/Tarde/Noite. 44 px: `ChoiceChip.module.css` `min-height: var(--touch-target)`, grids use `auto-fill`/`minmax(min(100%, …))` without `@media`. Real width checks: browser pending.
- [x] Polite `role="status"` always mounted in `DateStep` with the three announcements.
- [x] Step 2 errors: `PROFESSIONAL_NOT_FOUND` → clear professional, refetch professionals, `replace` step 1 + notice; others → `ErrorState`; cached data + failed refetch keeps data (`isError` needs `!hasData`); 60-day empty state with "Escolher outro profissional" only for `choose`.
- [x] Reload/deep link: `reconcileDraft` (pure, tested per dropped choice), guard only on settled queries, `replace` to the first incomplete step, notice only when a stored choice was dropped, empty draft → step 1 with no notice.
- [x] History: Back/Forward keep the draft; top-bar back = history back when `bookingFrom` matches, else `replace`; step 1 → store; X resets the draft; focus on the `h1` after a step change.
- [x] Layout: header and tab bar hidden under 768 only for a signed-in user on the booking route (`SiteLayout.module.css`); `.focused > header { display: block }` is safe because `.header` in `SiteHeader.module.css` has no `display`. Sticky ActionBar uses `env(safe-area-inset-bottom)` and `viewport-fit=cover` is set in `index.html`; aside `display:none` under 1024 and sticky from 1024; ActionBar `display:none` from 1024. Pixel checks: browser pending.
- [x] Stepper: one `ol` with `aria-current="step"`.
- [x] `passo=confirmar` with a complete draft → placeholder; session end clears memory + storage (`use-clear-cache-on-session-end.ts`, test added).
- [x] lint, typecheck, test, build green.

## Judgement of the declared deviations
1. Own `section` + `h1` + `useDocumentTitle` instead of `Page` — **accepted**. The Stepper must sit above the `h1`; the section is named by the `h1` and the focus ref is kept. 🟢 The document title stays "Agendar" on all three steps (WCAG 2.4.2 is met; a per-step title is optional).
2. `Button.trailingIcon` and 6 tokens — **accepted** (decorative `aria-hidden`, all six tokens are used). See the 🟡 about the missing Button test.
3. `RequirementsLinkState.resume: null` — **accepted**. `readRequirementsLink` accepts `null` only when it is exactly `null`; a tampered or missing `resume` still ignores the whole state. Both consumers (`use-verify-email-form.ts:32`, `PetCreatePage.tsx:21`) handle `null`; tested.
4. "Cadastrar outro pet" hidden with no compatible pet — **accepted**; the empty state already has "Cadastrar pet" with the same return state.
5. Step 3 placeholder with "Voltar para o horário" and no ActionBar — **accepted** (temporary until WC-017).
6. Visual loading `aria-hidden` plus one always-mounted live region — **accepted**. 🟢 A region that mounts already holding "Carregando horários" may not be announced by some screen readers, but the following "N horários em …" is a real change and is announced.
- **Auto-paging effect with `pageCount` in the deps** — **accepted**. It is bounded (`hasNextPage` turns false after 4 pages), stops on `isFetchNextPageError`, waits for the agenda to settle and uses `cancelRefetch: false`, so the StrictMode double effect dedupes. The page count covers the case where `isFetching` never renders true between two pages.
- **Two "Continuar" in jsdom** — **acceptable**. jsdom does not apply CSS modules. In a browser the aside is `display:none` under 1024 and the ActionBar is `display:none` from 1024, so exactly one is in the a11y tree at each width. This is guarded by CSS-text tests (`ActionBar.test.tsx`, `BookingPage.layout.test.ts`). The orchestrator should confirm it in the browser at 375, 800 and 1280.

## Required fixes
None.

## Important
- 🟡 `src/modules/appointments/controllers/use-booking-flow.ts:200` — `isSettled` needs `petsQuery.data !== undefined`, so when `/me/pets` fails the guard never runs. On a deep link to `passo=horario` with an empty draft the step shows "Carregando horários" forever (the availability query is disabled, so it stays `pending`; no retry, no redirect). With a stored draft the step runs unvalidated (pet size not re-checked). → When the pets query is in error and has no data, treat the guard as settled with `pets = []` (the draft then falls back to step 1, which shows the pets `ErrorState` + retry), and add a test.
- 🟡 `src/app/use-clear-cache-on-session-end.ts:13` and `src/store/use-booking-draft-store.ts:121` — the draft is cleared only on the `authenticated → other` transition. When the tab is reloaded after the session is already gone (boot ends `unauthenticated`), the draft stays in `sessionStorage`. The next sign-in in that tab restores it, and `reconcileDraft` keeps `note` (free text, used by WC-017) even when the pet is dropped. → Also reset the draft when a session starts for a different user, or at boot when the result is `unauthenticated`. A test would follow.
- 🟡 `src/test/shared/components/Button/` — the new `trailingIcon` prop has no test (rendered after the label, `aria-hidden`, name stays the label). → Add one case.

## Suggestions
- 🟢 `src/store/use-booking-draft-store.ts:60,77` — `isId` accepts any string ≤ 100 chars. `petId` and `professional.id` from storage go into query params (`pet_id`, `professional_id`) before the guard settles. → Reuse `isUuid` (`src/shared/utils/uuid.ts`) for `storeId`, `serviceId`, `petId` and `professional.id`, and check that the tests use UUIDs. `isUuid` has only indirect tests (the "servico not a UUID" case); a small unit test would help.
- 🟢 `src/modules/appointments/presentation/pages/BookingPage/BookingPage.tsx:161` — at 768–1023 there is no in-page "Voltar" on steps 2 and 3 (top bar is hidden, aside only from 1024, ActionBar has only Continuar). This follows the spec; consider an ActionBar secondary action in a later task.
- 🟢 `use-booking-flow.ts:95` — `openDraft` writes to the store (and `sessionStorage`) inside a `useState` initialiser during render, with unvalidated `storeId`/`serviceId` from the URL. It is idempotent and safe in StrictMode, but a mount effect or a route-level loader would be cleaner.

## Learnings for context
- The booking draft precedence is resumed selection (same service) > `sessionStorage` draft (same service) > empty, applied once at mount with `start` + `hydrate`; the guard (`reconcileDraft`) runs only when pets, professionals and service have settled — `src/modules/appointments/controllers/use-booking-flow.ts`
- `ActionBar` and the `BookingSummary` aside are mutually exclusive by CSS only (`display:none` under 1024 / from 1024), so jsdom has two "Continuar" buttons; tests use `getAllByRole(...)[0]` — `src/test/modules/appointments/presentation/pages/BookingPage/BookingPage.integration.test.tsx:94`
- `SiteLayout` focused flow is `useMatch(paths.booking) && isAuthenticated` and hides direct-child `header`/`nav` under 768 through `.focused > …` (the guest login prompt keeps the normal chrome) — `src/navigation/SiteLayout/SiteLayout.tsx`
- `RequirementsLinkState.resume === null` means "return only" and works only when exactly `null` (tampered → whole state ignored) — `src/navigation/requirements-return.ts:129`
- Known gap: the draft is not cleared when boot ends unauthenticated, only on `authenticated → other` — `src/app/use-clear-cache-on-session-end.ts`
