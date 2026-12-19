# QA — WC-010 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (148 files / 1694 tests) · build ✅ (main JS 454.49 kB < 500 kB; `change-email-pages` own chunk 6.07 kB) · browser pending (orchestrator)

## Acceptance criteria
- [x] Entry points: "Alterar e-mail" in the phone action list and the side menu (after "Endereços", right before "Alterar senha"); menu link has no `end`, so it is `aria-current="page"` on both `/conta/email` and `/conta/email/codigo` — `AccountPage.test.tsx` (order + `it.each` on both routes).
- [x] Step 1 page: h1, "E-mail atual", hint linked to the field, `type="email"`/`autoComplete="email"`/maxLength 255, `PasswordField` `current-password`, "Enviar código"; `/me` pending → `Loading`, error → `ErrorState` with retry — `ChangeEmailPage.test.tsx`, `use-change-email-form.test.tsx`.
- [x] Client validation: no request, errors on fields, focus on first; same-as-current (trim + case-insensitive); password never trimmed — `validateNewEmail` in `auth-validation.ts`, `validateCurrentPassword` in `shared/validation/person-validation.ts`; tests in controller and validation suites.
- [x] 202 → `/conta/email/codigo` with only `{ newEmail, notice }` (trimmed); password only in RHF + mutation variables, removed by `gcTime: 0` + `reset()` in `finally`; double click = 1 request (ref guard, kept locked while leaving) — controller tests.
- [x] 422 per field (whitelist `newEmail`, `currentPassword`) + focus; unknown field → `FormAlert`; 429/503 → `getErrorMessageWithRetry` in `FormAlert`, values kept — controller `it.each`.
- [x] Step 2 page: h1, lead with bold e-mail, 202 notice (`FormAlert` info), WC-015 `CodeForm`/`OtpField` via `useCodeForm({ codeJustSent: true })`, 60 s cooldown, "Usar outro e-mail" (replace, prefilled, password empty) — `ChangeEmailCodePage.test.tsx`.
- [x] Direct URL without state → `<Navigate replace>` to `/conta/email`, no request — page test + `RootRouter.integration`.
- [x] Right code: datasource returns `unknown`, `toConfirmedSessionTokens` fails closed (`INVALID_RESPONSE`, session untouched, `it.each` of bad bodies) before `sessionRepository.startSession`; `onSuccess` returns `invalidateQueries(meKeys.all, refetchType 'all')` so `mutateAsync` waits for the new `/me` (test holds `/me` and asserts the page is still on the code step); status stays `authenticated` throughout; replace to `/conta` with "E-mail alterado."; Back does not reopen the code step.
- [x] `INVALID_VERIFICATION_CODE` → boxes cleared + focus; 422 `code`; 429 with time — delegated to `useCodeForm`, covered in controller test.
- [x] 409 `EMAIL_ALREADY_IN_USE` → replace to step 1 with server message, empty fields, autofocus on "Novo e-mail"; state cleared from history (reload/Back do not repeat it) — `it.each` 409/503 + step-1 tests.
- [x] 503 on confirm → step 1 with `CODE_SPENT_MESSAGE` (A3).
- [x] Resend: 202 notice replaces the previous one, cooldown restarts and is announced; 503 → `FormAlert`.
- [x] No secrets: `expectNoSecretsInMutationCache` after success and errors on both steps; history state holds only `newEmail`/`notice`/`errorMessage` (`readChangeEmailState` whitelists strings).
- [x] Guest: both routes inside `RequireAccount`; both in `RETURNABLE_PATTERNS`; returning to `/conta/email/codigo` lands on `/conta/email` (no state → redirect) — `RootRouter.integration` + `return-path.test.ts`.
- [~] Responsive/a11y: base CSS full width, single `@media (min-width: 768px)`, long e-mails wrap, buttons stretch in a column flex container, one h1 per page — CSS-module test + code reading. **Browser pending:** 320 px (6 boxes, no horizontal scroll), 44 px targets, 200% zoom, keyboard-only flow, two tabs during confirm.
- [x] lint, typecheck, test, build green; bundle under 500 kB.

## Implementer deviations (judged)
- Validators: `validateCurrentPassword` moved to shared (reused by change password), `validateNewEmail` in `auth-validation.ts` next to `validateRegisterEmail` — allowed by the spec fallback; OK.
- `/conta/email/codigo` returnable: harmless, the page itself falls back to step 1; OK.
- Form aligned to the start (not centered) at ≥ 768: same as WC-009 `account/presentation/components/form.module.css`; consistent, OK.
- Menu position after "Endereços": still immediately before "Alterar senha"; OK.
- Strict token mapper: stricter than `password-repository` (which uses `toSessionTokens` directly); OK and safer.
- Autofocus only on return from step 2: meets "focus on Novo e-mail" for 409/503; OK.

## Required fixes
None.

## Important
None.

## Suggestions
- 🟢 `src/modules/auth/data/repository/email-change-repository.ts:42` — `toConfirmedSessionTokens` could live next to `toSessionTokens` in `src/data/repository/auth-repository.ts` and be reused by `src/modules/account/data/repository/password-repository.ts:22`, which has the same "old tokens already dead" risk.
- 🟢 `src/modules/auth/presentation/components/ChangeEmailForm/ChangeEmailForm.module.css` duplicates `account/presentation/components/form.module.css` (module boundary); keep them in sync or move the account form styles to `shared`.
- 🟢 After 409/503/"Usar outro e-mail" the history holds two step-1 entries (spec-mandated replace over the code step); acceptable, just note it in the browser check.

## Learnings for context
- Change-email confirm validates the token body with `toConfirmedSessionTokens` (datasource returns `unknown`) before `startSession` — `src/modules/auth/data/repository/email-change-repository.ts`
- Returning the `invalidateQueries` promise from mutation `onSuccess` makes `mutateAsync` wait for the `/me` refetch before navigating — `src/modules/auth/data/queries/use-confirm-email-change-mutation.ts`
- `validateCurrentPassword`/`CURRENT_PASSWORD_REQUIRED` now live in `src/shared/validation/person-validation.ts` (re-exported by `auth-validation.ts`) — `src/modules/account/controllers/use-change-password-form.ts`
- Auth pages mounted under the account layout go through a single lazy entry `src/modules/auth/change-email-pages.ts` (own chunk) — `src/navigation/RootRouter.tsx`
- Account menu items without `end` stay `aria-current` on nested steps (`/conta/email/codigo`) — `src/modules/account/presentation/pages/AccountLayout/AccountLayout.tsx`
