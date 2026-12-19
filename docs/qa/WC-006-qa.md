# QA — WC-006 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (172 files, 2059 tests) · build ✅ · browser pending (orchestrator)

## Acceptance criteria
- [x] Both missing items in one checklist ("2 itens pendentes", never one after another) — hook test "ao abrir com e-mail e pet faltando" + code read (`use-account-requirements-checklist.ts` start check)
- [x] Cached `/me` revalidated once (`refetch({ cancelRefetch: false })` joins an in-flight GET, StrictMode-safe); opens only if still missing — hook tests assert `getMe` called once
- [x] 403 → rows from `details` (known in fixed order, unknown deduped by field → server rows), `reportedAt`, force refetch, `false` for other errors — `account-requirements.ts`, `openFromApiError`, hook tests
- [x] Server row: message + "Pendente", no action, never done; "Tentar novamente" + note when only server rows remain — `account-requirements-view.ts`
- [x] "Continuar" `aria-disabled` + description, no-op; all done → closes and calls `onContinue` — dialog tests
- [x] E-mail row → `/confirmar-email` without `codeJustSent` and no resend; "Agora não"/"Continuar" return with resume — `use-verify-email-form.ts`, hook test "Verificar agora → … sem reenvio", VerifyEmailPage tests
- [x] Pet row → `/pets/novo`; save replaces with the booking path + resume; Cancelar returns with resume — `PetCreatePage.tsx`, PetCreatePage tests
- [x] Return by buttons or browser Back reopens with same rows, ≤ 1 GET `/me` (skipped when `/me` updated after `leftAt`), fixed row "Pronto" — hook tests (Back, reload while open, ≤ 1 GET)
- [x] Count drop announced in an always-mounted `role="status"` — `announced` state + dialog test
- [x] `/me` failure: FormAlert + "Recarregar dados" when open; `gate: 'unavailable'` + `retry` at start — hook tests
- [x] "Agora não"/X/Esc close, `onDismiss`, focus to `focusAfterCloseRef` or opener — dialog test (Esc via manual `cancel`), hook test
- [x] Focus starts on `h2`, `<ul>` rows, text statuses, `aria-hidden` icons; Tab order rows → primary → "Agora não" (→ X) — dialog tests. Real trap: browser pending
- [x] Sheet < 768 (safe-area bottom padding in `Dialog.module.css`, scroll inside, 48 px link / 44 px X, wraps action) / dialog ≥ 768 with X — CSS class tests + code read; widths 320/390/768/1024/1440: browser pending
- [x] Tampered `location.state` ignored (`readRequirementsResume`/`readRequirementsLink` fail closed; `returnTo` through `toSafeReturnPath`/`RETURNABLE_PATTERNS`, so no open redirect) — `requirements-return.ts`, tests incl. `https://evil.example`
- [x] lint, typecheck, test, build green

## Required fixes
None.

## Important
- 🟡 `src/navigation/BookingPlaceholderPage/BookingPlaceholderPage.tsx` — no test of its own: the four gate states (checking Loading, unavailable ErrorState + retry, blocked "Ver pendências" reopening the checklist, ready "Em breve") and focus on the `h1` after closing are untested (only `RootRouter.test.tsx` covers "ready"). The page is provisional (WC-005 replaces it), but the declared deviation 6 is behaviour → add a small page test (can be done by WC-005 if it keeps the states, otherwise now).
- 🟡 `use-account-requirements-checklist.ts` (`gate` computed live): after `ready`, a later `/me` change to "missing" flips the gate to `blocked`, so a host that unmounts its steps on `gate !== 'ready'` loses the user's progress mid-flow. Acceptable now (placeholder); WC-005 must latch "started" on its side or the hook should freeze the gate after the first settle. Document in the WC-005 spec.

## Deviations judged
1. Reuse of `getApiErrorDetails` + `hasApiErrorCode`: OK (keeps the `shared/helpers` error rule; no new export needed).
2. Fallback "Há uma pendência na sua conta." for an empty server message: OK (row never empty; `readOthers` also rejects empty messages in state).
3. Hint visually hidden + `aria-describedby`, none on "Tentar novamente": OK (hint only when blocked; matches AC).
4. Close X last in DOM, positioned top-right from 768: OK. The spec fixes Tab order as rows → primary → "Agora não" and the dialog has Esc and "Agora não" as equivalents; a close control at the end of the dialog is a common, meaningful sequence (2.4.3 passes). No change.
5. Cancelar as push with `cancelState`: OK (history: booking[resume] → pet form → booking[resume], closing replaces the last entry; Back goes to the pet form once, then to the entry that reopens the checklist). Slight redundancy, no loss.
6. Placeholder states: OK, see the 🟡 on tests.
7. Gate live: see the 🟡.

## Suggestions
- 🟢 `AccountRequirementsDialog.module.css` `.close`: the h2 has no `padding-inline-end` at ≥ 768, so a very long title (custom action copy later) could run under the X. Add `padding-inline-end: var(--touch-target)` to the title in the sheet variant when WC-005 changes copy.
- 🟢 Browser to verify (Risk 1 in the spec): the click does `navigate(replace)` then `navigate(push)` synchronously; confirm in the browser that history ends as `[booking(resume), /confirmar-email]` and that Back reopens the checklist; and focus trap, return to h1, 320 px, 200% zoom, safe-area.
- 🟢 Back chain leaves an earlier entry with a stale `requirementsResume` (reopens the checklist on a second Back). Spec-compliant ("reload/Back reopens"); just be aware.

## Learnings for context
- Checklist return contract: the row click replaces the current entry's state with `requirementsResume` and then pushes `{ returnTo, resume }`; target pages read it with `readRequirementsLink` (fail closed) and return with `{ requirementsResume }`; closing the checklist removes the key via replace — `src/navigation/use-account-requirements-checklist.ts`, `src/navigation/requirements-return.ts`
- `useAccountRequirements.revalidate` uses `refetch({ cancelRefetch: false })` to join an in-flight `/me` and `unlessUpdatedAfter` reads `getQueryState` directly (observer may not have rendered) — `src/data/queries/use-account-requirements.ts`
- `PetForm` takes `cancelState` and `ButtonLink` accepts `state`; `VerifyEmailLocationState` now carries `resume` — `src/modules/pets/presentation/components/PetForm/PetForm.tsx`, `src/navigation/AfterSignInRedirect.tsx`
- `RequirementRow` (`<li>` with icon tile, text status, `ButtonLink` described by the title) and `--icon-tile-size` are shared pieces for checklists — `src/shared/components/RequirementRow/RequirementRow.tsx`, `src/shared/theme/tokens.css`
- Booking route renders `BookingPlaceholderPage` (hook + dialog, gate states) until WC-005 — `src/navigation/BookingPlaceholderPage/BookingPlaceholderPage.tsx`
