# QA — WC-017 (round 2, final)

**VERDICT:** APPROVED

**Round 2 checks:** lint ✅ · types ✅ · tests ✅ (195 files / 2383 tests) · build ✅ · browser: done by the orchestrator (22/12 09:00 booking, draft null, reload = 1 GET, Back → step 2 → step 1)

## Round 2 (targeted verification)
- 🔴 1 submit lock — fixed. `use-booking-confirm-step.ts:200-213`: the lock (`isSubmittingRef`, `isSubmitting`) is held only when `isBooked`; every error releases it before the `isLeaving` early return. The 3 tests under "segundo envio depois de um erro que muda de passo" (SLOT_UNAVAILABLE, PROFESSIONAL_NOT_FOUND, PET_SIZE_NOT_ACCEPTED) go back to step 3 and the 2nd POST lands on the confirmed URL.
- 🟡 2 late 201 after unmount — fixed. `use-booking-flow.ts:282-290,418-425`: `isMountedRef`; `leave()` resets the draft directly when unmounted. Test "201 depois de o usuario sair da pagina" asserts store and sessionStorage are empty.
- 🟡 3 note error cleared on change — fixed (`use-booking-confirm-step.ts` `register` onChange + `getFieldState`); 6a asserts `aria-invalid` and the description are gone after typing.
- 🟡 4 conflict "Escolher outro horário" → book again — fixed, new test at `BookingPage.confirm.integration.test.tsx:437`.
- 5 `isLeaving` / `onCreated` — sound. `onCreated: flow.leave` runs first in `onSuccess`, so `wantsAvailability` and the guard (`use-booking-flow.ts:160,218`) are off before the invalidations refetch; new test covers the refetch already showing the new booking. `leave` is called only on success and on "Voltar para a loja" (both unmount the page); no error branch sets it, so the guard stays active after errors. No regression in branches 1–10 (all tests green).
- Remaining 🟢: none new. Residual risk: if "Voltar para a loja" navigation were cancelled, `isLeaving` would stay true until remount (very low).

---
# Round 1 (kept for history)

**VERDICT (round 1):** REJECTED

**Checks:** lint ✅ · types ✅ · tests ✅ (full suite, 196 files / 2378 tests) · build ✅ · browser: pending (orchestrator)

## Acceptance criteria
- [x] Step-3 summary, note (hint + counter linked, maxLength 500, announcements 50/10/0), request body only via `toCreateAppointmentRequestDto`, trimmed note, `professional_id` only for `chosen` — read the code and `BookingPage.confirm.integration.test.tsx` (summary, observação, envio blocks).
- [ ] Double submit / "Confirmar stays enabled = retry" — the lock is never released when an error takes the user to step 1/2 (see 🔴 1). Two submits in the same tick do send one request, but the next visit to step 3 is dead.
- [x] Error order 1–10 — implemented in `use-booking-confirm-step.ts:105-165` in the spec order; each branch has a test (1a, 1b, 2a, 2b, 3, 3b, 4, 5, 6a, 6b, 7 `it.each`, 8, 9 `it.each`, 10).
- [x] 409 `PET_SCHEDULE_CONFLICT` parser reads `details[0].conflict` as in `../backend/docs/api/appointments.md:77-99`; unreadable → generic message, no "Ver agendamento".
- [x] 403 → `openFromApiError`; empty details → alert with the server message; Continuar focuses Confirmar (`focusAfterCloseRef`) and never re-submits (test 1a).
- [x] Success: `setQueryData(detail)`, `lists()` (prefix of `petUpcomingAll()`) and availability invalidated, `navigate(..., { replace: true })`, `gcTime: 0` + `reset()` in `finally`, `expectNoSecretsInMutationCache` in the test.
- [x] Confirmed page: cache hit = 0 requests, reload = 1 GET, non-UUID = no request, 404/400 → "não encontrado", other → `ErrorState` + retry, focus on the h1, Agenda tab `aria-current` (`RootRouter.test.tsx` new cases). `FRESHNESS.live` is 30 s, so the cached detail is not refetched on mount.
- [x] `/agenda/:id` placeholder and both patterns in `RETURNABLE_PATTERNS`.
- [ ] Mobile-first CSS (320 / 44 px / ActionBar / aside from 1024) — CSS read and layout tests pass; real viewport check is browser: pending.
- [x] lint, typecheck, test, build green.

## Required fixes
1. 🔴 `src/modules/appointments/controllers/use-booking-confirm-step.ts:200-203` (with `:171`, `:175`) — when `handleError` returns `isLeaving: true` (`SLOT_UNAVAILABLE`, `PROFESSIONAL_NOT_FOUND`, `PET_SIZE_NOT_ACCEPTED`, and `PET_NOT_FOUND` through `choosePet` after the other path), `finally` returns before `isSubmittingRef.current = false` and `setIsSubmitting(false)`. The hook lives in `BookingScreen`, which stays mounted across steps, so after the user picks another slot and returns to step 3, Confirmar is `aria-busy` + `aria-disabled`, the status region says "Confirmando agendamento" and `submit` returns on `isSubmittingRef.current` without sending anything. Reproduced with a scratch test (scratchpad, not in the repo): hydrate, step 2 → 3, reject with 409 `SLOT_UNAVAILABLE`, pick 14:00, Continuar, click Confirmar: the button reads `aria-busy=true aria-disabled=true` and `createAppointment` stays at 1 call. This is the most common error path (the slot was taken), so the user cannot book at all until a reload. → Keep the lock only for success (`outcome` of the `then`); release `isSubmittingRef` and `isSubmitting` for every error outcome, including the ones that navigate away. Add an integration test: `SLOT_UNAVAILABLE` → pick another slot → step 3 → Confirmar sends a second POST and ends on the confirmed URL (do the same for `PET_SIZE_NOT_ACCEPTED` or `PROFESSIONAL_NOT_FOUND`). None of the current tests visits step 3 twice.

## Important
- 🟡 `use-booking-confirm-step.ts:188-194` + `use-booking-flow.ts:424` (deviation 2) — if the user leaves the page (Back, link) while the POST is pending and the 201 arrives after the unmount, `.then` still calls `onBooked` (navigates to the confirmed page, which is arguably right) but `discardDraftOnLeave()` only sets a ref after the unmount cleanup already ran, so the draft (with the personal note) stays in `sessionStorage` until the session ends. → In the `.then`, call `useBookingDraftStore.getState().reset()` directly when the page is already unmounted (track a `mountedRef`), or reset in the mutation's `onSuccess`. Add a test with a deferred POST and an unmount.
- 🟡 `use-booking-confirm-step.ts:124-146` — a server `customer_note` error stays on the field (`aria-invalid`) while the user edits the text; it is cleared only on the next submit. → `clearErrors('customerNote')` in the note `onChange` (the `register` option already exists). Add an assertion to test 6a.
- 🟡 Test gap for the 409 conflict flow: test 2a checks the message, the link and invalidations, but there is no test that "Escolher outro horário" goes to step 2 with the slot cleared, and none for `PET_NOT_FOUND`/`PROFESSIONAL_NOT_FOUND` followed by a second booking. These are the paths where 🔴 1 hid.

## Deviations judged
1. Data layer in `src/data/`: accepted. Same pattern as WC-005 (pets) and the create mutation correctly stays in the module because it uses `availabilityKeys`. Tests mirrored under `src/test/data/`.
2. Reset on unmount: accepted for the normal path (avoids the guard sending the user to step 1), but see 🟡 about a response arriving after the unmount.
3. `openFromApiError` returning `false` for an empty 403: accepted; `/me` is still refreshed; unit tests cover true/false cases. Only one caller (`BookingPage`).
4. Invalidating only `lists()`: accepted; `petUpcomingAll()` is under it (`appointments-keys.ts`) and tests assert the pet agenda is refetched.
5. `leavingFrom`: accepted, tests 3/3b cover history back with the guard. It is cleared as soon as the step changes; if a navigation never changes the step the guard stays paused, which is low risk.
6. Separate `BookingPage.confirm.integration.test.tsx`: accepted (the file is already large). Shared helpers in `src/test/support/appointments.ts`.
- `Button.labelSuffix`: accepted (WCAG 2.5.3, space outside the visually-hidden span as in PENDENTES WC-008). `Button.test.tsx` covers it.
- `TextAreaField.counter`: accepted, `aria-describedby` = hint + counter + error. The counter itself is not a live region; the announcements come from the separate status region, so there is no double speech.
- `ApiError.rawDetails` + `getApiErrorRawDetails`: accepted. Fail-closed parsers read it; `to-api-error.test.ts` covers it. Not logged anywhere (Sentry options drop request bodies, no `console` in the module).

## Focus areas
- Idempotency: the appointments API has no `Idempotency-Key` (only orders do) and the mobile port says the same (`../mobile/src/modules/appointments/controllers/use-booking-confirm.ts:41`). After a network error the web shows "Confira em Agenda…" with "Ver agenda" and invalidates lists and availability; a blind retry that did reach the server answers 409 `PET_SCHEDULE_CONFLICT` (same pet, same time), which shows "Ver agendamento". Safe.
- `customer_note`: `maxLength` 500, `.trim()` at submit (matches the server's UTF-16/NBSP trimming), key absent when blank, kept raw in the draft, never logged, cleared from the mutation cache. U+0000 is not stripped; the server 422 lands on the note field (branch 6a).
- Browser items still pending (orchestrator): 320 px without horizontal scroll, 44 px targets, ActionBar not covering the error block/note, aside from 1024, Back/Forward after the confirmed page, live announcements of the counter with a real screen reader, focus on the h1 after reload.

## Suggestions
- 🟢 `netlify.toml`, `docs/specs/WC-007-agenda.md` and `docs/specs/WC-012-home.md` are untracked in the same tree; keep them out of the WC-017 commit (`git commit -- <paths>`).
- 🟢 A U+0000 guard in `toCreateAppointmentRequestDto` (or a note validation message) would avoid a round trip; low value.
- 🟢 The document title stays "Agendar" on step 3 (already open from WC-005).

## Learnings for context
- A controller hook called in `BookingScreen` survives step changes, so a submit lock (`isSubmittingRef`) must be released on every error outcome even when the error navigates to another step; only success may keep it — `src/modules/appointments/controllers/use-booking-confirm-step.ts`
- Appointments have no idempotency key; the safety net after a network error is the 409 `PET_SCHEDULE_CONFLICT` on retry plus "Confira em Agenda" — `../backend/docs/api/appointments.md`, `src/modules/appointments/service/booking-confirm-copy.ts`
- A scratch Vitest config can run a test outside `src/test/` without touching the repo: `mergeConfig` of `vite.config.ts` with `test.include` of an absolute path, a `node_modules` symlink in the scratch dir, and the file name as a positional filter — scratchpad only
- `FRESHNESS.live` is 30 s, which is why `setQueryData(detail)` followed by the confirmed page makes 0 requests — `src/data/queries/query-freshness.ts`, `src/data/queries/use-appointment-query.ts`
