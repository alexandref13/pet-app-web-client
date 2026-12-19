# WC-010 — Change e-mail (password → code)

## Goal
From Conta, the signed-in customer changes their e-mail as in the app (MOB-009): new e-mail + current password → 6-digit code sent to the new address → new session, back to Conta with the new (verified) e-mail. Mobile-first, inside the WC-009 account layout.

## Acceptance criteria
- [ ] Given `/conta` (phone action list) or the account side menu (≥ 1024), then an "Alterar e-mail" entry (between "Editar perfil" and "Alterar senha") leads to `/conta/email`; the menu item has `aria-current="page"` on `/conta/email` and `/conta/email/codigo`.
- [ ] Given `/conta/email`, then the page (h1 "Alterar e-mail") shows "E-mail atual: <e-mail do /me>", the hint "Enviaremos um código para o novo e-mail. O atual continua valendo até você confirmar.", fields "Novo e-mail" (`type="email"`, `autoComplete="email"`, maxLength 255) and "Senha atual" (`PasswordField`, `autoComplete="current-password"`), and button "Enviar código"; `/me` pending → loading; `/me` error → `ErrorState` with retry.
- [ ] Given invalid input, when submitting, then no request runs and the errors go to the fields (`aria-describedby`, focus on the first): blank/format/> 255 as the register e-mail, "Informe um e-mail diferente do atual." (trimmed, case-insensitive), "Informe a senha atual."; the password is never trimmed.
- [ ] Given valid input, when the 202 arrives, then the user goes to `/conta/email/codigo` with only `{ newEmail, notice }` in navigation state (trimmed e-mail, 202 message); the password is not in the mutation cache, URL, history state or storage; double submit sends one request.
- [ ] Given 422 (`new_email`, `current_password` e.g. "Senha atual incorreta."), then each message lands on its field with focus on the first; any other field → `FormAlert`. Given 429 or 503, then `FormAlert` shows the message with the retry time; the form stays usable with its values.
- [ ] Given `/conta/email/codigo` with state, then the page (h1 "Confirme o novo e-mail") shows "Enviamos um código de 6 dígitos para **<newEmail>**.", the 202 notice (`FormAlert` info), the WC-015 `CodeForm` (`OtpField`, auto-submit on the 6th digit, "Confirmar"), "Reenviar código" in a 60 s cooldown from opening, and a link "Usar outro e-mail" (→ `/conta/email`, replace, prefilled with `newEmail`, password empty).
- [ ] Given `/conta/email/codigo` opened without valid state (direct URL), then it redirects (replace) to `/conta/email` with no request.
- [ ] Given the right code, when confirming, then `POST /me/email-change/confirm` returns tokens that start a new session in this tab (no sign-out, no splash, other tabs keep working via the rotated refresh token), `/me` is refetched before leaving, the user lands on `/conta` (replace: Back does not reopen the code step) with the notice "E-mail alterado." (`role="status"`), and the e-mail shown is the new one, marked verified.
- [ ] Given `INVALID_VERIFICATION_CODE`, 422 `code`, 429 (Retry-After) on confirm, then `useCodeForm` handles them as in WC-015 (boxes cleared + focus on the first box with the message, or `FormAlert` with the time).
- [ ] Given `409 EMAIL_ALREADY_IN_USE` on confirm, then the user returns (replace) to `/conta/email` with empty fields, focus on "Novo e-mail" and the server message in `FormAlert` (error); reloading that page does not show the message again.
- [ ] Given `503` on confirm (code spent per contract), then the user returns (replace) to `/conta/email` with "Não foi possível concluir a troca agora. Informe o novo e-mail e a senha para receber outro código." (A3).
- [ ] Given "Reenviar código", then `POST /me/email-change/resend` shows its 202 message as the notice and restarts the 60 s cooldown (announced in `role="status"` when it frees); 503 → `FormAlert`.
- [ ] Given success or any error on both steps, then `expectNoSecretsInMutationCache` passes (password, code and tokens absent) and `history.state` never holds the password, code or tokens.
- [ ] Given a guest on `/conta/email` or `/conta/email/codigo`, then `RequireAccount` (WC-016) shows the LoginPrompt with 0 requests; after signing in, `/conta/email` is returned to (the code step falls back to step 1).
- [ ] Responsive/a11y: base CSS for 320–390 px, `@media` 768/1024 only; at 320 px no horizontal scroll and the 6 OTP boxes fit; inputs/buttons ≥ 44 px tall < 768, buttons full width < 768; "Voltar para Conta" link only < 1024 (WC-009 pattern); one h1 per page; keyboard-only flow works; results announced; 200% zoom reflows.
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green; main bundle under 500 kB.

## Scope
**In:** `/conta/email`, `/conta/email/codigo`, account entry points, data layer for the 3 e-mail-change routes, tests.
**Out:** e-mail change from the booking checklist, dark mode, changes to `CodeForm`/`OtpField` beyond props they already have, other tabs reacting to the new e-mail before their own `/me` refetch.

## Context used
- `ctx-convencoes`: RHF + `useRef` anti double submit, 422 whitelist → `setFocus`, catch order, secrets `gcTime: 0` + `reset()`, helpers only from `shared/helpers`, `@media` literals.
- `ctx-dominio` / `ctx-feature-auth-session`: code rules (6 digits, 5 tries, 429 Retry-After), `useResendCountdown`, `meKeys.all` invalidation after confirming.
- Mobile `ctx-feature-auth-screens` › "Alterar e-mail logado" (MOB-009): `validateNewEmail`, `validateCurrentPassword`, clear only the password after 202, `startSession` on confirm, 409 → step 1 with message. Code: `../mobile/src/modules/auth/controllers/use-change-email{,-code}-form.ts`.
- WC-015 (`useCodeForm`, `CodeForm`, `OtpField`), WC-002 reset-code step (`use-reset-code-form.ts`, `ResetCodePage.tsx`: state reader + redirect), WC-009 spec (AccountLayout, AccountMenu, notices via `readNotice`, change-password `startSession` in repository), WC-016 spec (`RequireAccount`, `RETURNABLE_PATTERNS`).

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/navigation/paths.ts` | `accountEmail: '/conta/email'`, `accountEmailCode: '/conta/email/codigo'` |
| edit | `src/navigation/RootRouter.tsx` (WC-016 tree), `return-path.ts` | both routes as children of the `/conta` `AccountLayout` inside `RequireAccount`, lazy like WC-009 account pages; `/conta/email` in `RETURNABLE_PATTERNS` |
| edit | `src/modules/account/presentation/components/AccountMenu`, `pages/AccountPage` | "Alterar e-mail" entry (link by prop/`paths`, per WC-009) |
| edit | `src/shared/validation/person-validation.ts` (WC-009 move; else `modules/auth/service/auth-validation.ts`) | `validateNewEmail(value, currentEmail)`, `validateCurrentPassword` (port of mobile) |
| create | `src/modules/auth/data/dtos/email-change-dto.ts`, `models/email-change.ts` | request DTOs (`new_email`, `current_password`; `code`), input types |
| create | `src/modules/auth/data/datasource/email-change-datasource.ts` | the 3 authenticated `POST`s via `httpClient` |
| create | `src/modules/auth/data/repository/email-change-repository.ts` | `request` (e-mail trimmed, password raw → 202 message with fallback), `confirm` (code trimmed → `toSessionTokens` → `sessionRepository.startSession`, returns `void`), `resend` (message) |
| create | `src/modules/auth/data/queries/use-{request,confirm,resend}-email-change-mutation.ts` | `gcTime: 0` on all; confirm `onSuccess` returns `invalidateQueries(meKeys.all, refetchType 'all')` |
| create | `src/modules/auth/controllers/use-change-email-form.ts`, `use-change-email-code-form.ts` | step controllers (below) |
| create | `src/modules/auth/presentation/components/ChangeEmailForm/`, `pages/ChangeEmailPage/`, `pages/ChangeEmailCodePage/` (+ `.module.css`) | forms in `Page` (not `AuthCard`) |

## Solution design
- **Module:** pages live in `modules/auth` (like MOB-009) to reuse `useCodeForm`/`CodeForm` without a cross-module import; the router nests them under `AccountLayout`.
- **State between steps:** `readChangeEmailState(state)` (controller file, like `readPasswordResetState`) → `{ newEmail?, notice?, errorMessage? }`, read once with `useState`. Step 1 uses `newEmail` as prefill and `errorMessage` as `FormAlert`, then clears state with `navigate(…, { replace: true, state: null })`. Password and code never enter navigation state.
- **Step 1 controller:** `useMeQuery()` owner for the current e-mail; rules memoized on it; 422 whitelist `newEmail`, `currentPassword`; else `getErrorMessageWithRetry` in `FormAlert`; `finally` → `request.reset()`; success → `navigate(paths.accountEmailCode, { state: { newEmail, notice } })`.
- **Step 2 controller:** wraps `useCodeForm({ codeJustSent: true })`. `submitCode`: `confirm.mutateAsync(code)`; `finally` `confirm.reset()`; 409 → `navigate(paths.accountEmail, { replace, state: { errorMessage: server message } })` and return; 503 → same with `CODE_SPENT_MESSAGE`; other errors rethrown to `useCodeForm`. Success → `navigate(paths.account, { replace, state: { notice: EMAIL_CHANGED_NOTICE } })`. `resendCode` → `resend.mutateAsync()` with `reset()` in `finally`. Exposes `hasEmail` for the redirect; notice = resend notice ?? state notice.
- **Session:** tokens never reach mutation data (repository starts the session, as WC-009 change password); `setSession` keeps `status` authenticated, so no route swap.
- **Layout:** single column, form `max-width` from tokens, centered in the account content area ≥ 768; buttons full width < 768. Messages and constants exported for tests (`EMAIL_CHANGED_NOTICE`, `CODE_SPENT_MESSAGE`, titles).

## Consumed API contract
| Method · route | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `GET /me` | bearer | — | 200 `MeDto` (`email`, `email_verified`) | 401 |
| `POST /me/email-change` | bearer | `{ new_email, current_password }` (password never trimmed) | 202 `{ message }` (same whether free or taken) | 400 `MALFORMED_REQUEST`, 401, 422 `new_email`/`current_password`, 429 `Retry-After` (5 wrong passwords/15 min, shared with `PUT /me/password`), 503 `Retry-After` |
| `POST /me/email-change/confirm` | bearer | `{ code }` (6 digits) | 200 tokens (as login); all previous sessions revoked; e-mail verified | 400 `INVALID_VERIFICATION_CODE`, 401, 409 `EMAIL_ALREADY_IN_USE` (code used up), 422 `code`, 429 `Retry-After`, 503 (code spent) |
| `POST /me/email-change/resend` | bearer | — | 202 `{ message }` (always) | 401, 503 |

Source: `../backend/docs/api/auth.md#change-e-mail-logged-in`, `users.md`.

## Expected tests (`src/test/`, mirroring `src/`)
- `email-change-repository`: request body trims e-mail and keeps password raw; confirm calls `startSession` with mapped tokens and resolves `void`; invalid token body → `INVALID_RESPONSE`, no `startSession`; 202 without message → fallback.
- `person-validation`: `validateNewEmail` (same as current with case/spaces, format, 255), `validateCurrentPassword`.
- `use-change-email-form`: validation blocks request; 202 → navigates with `{ newEmail, notice }` only; 422 per field + focus; 429/503 `FormAlert`; double submit = 1 request; `errorMessage` state shown once and cleared; prefill from state; no secrets in mutation cache after success and error.
- `use-change-email-code-form`: success → `startSession`, `/me` refetched, `/conta` with notice (replace); 409 and 503 → step 1 with the right message; invalid code → boxes cleared; resend restarts cooldown; no secrets in mutation cache.
- Pages: labels/hint/`aria-describedby`; code page without state → redirect; "Usar outro e-mail" prefill; `AccountMenu`/`AccountPage` entry and `aria-current`.
- Narrow viewport: CSS-module assertion that the full-width buttons are the base rule and only the 768 `@media` changes them; `css-guard` green.
- `RootRouter.integration` (fake datasources): Conta → Alterar e-mail → code → Conta shows new e-mail verified; guest `/conta/email` → prompt → sign in → back.

## Risks
- After the 200 every older token is dead: a token mapping or storage failure leaves this tab without a usable session (next request → `expired`). Mapper fails closed before `startSession`; covered by test.
- Another tab refreshing with the old token during confirm may end as `expired` (storage already has the new token; reload restores). Check with two tabs, as WC-009.
- Depends on WC-016 (tree, `RequireAccount`) and WC-009 (AccountLayout, menu, validators move); implement after both are merged.
- `/me` refetch failing after success: user still lands on Conta (its own error/retry).

## Assumptions
- A1: Pages in `modules/auth` (mirrors MOB-009; avoids moving `useCodeForm`/`CodeForm` to `shared`).
- A2: `newEmail` + 202 notice travel in navigation state (like the reset-code step), so F5 on the code step still works; browser Back from step 2 shows an empty step 1 (prefill only via "Usar outro e-mail").
- A3: 503 on confirm returns to step 1 (contract: the code is spent); mobile only shows a generic error there.
- A4: No design frame for this flow; copy above and WC-009 visuals (Page, form card, tokens) are used.
- A5: `/me` refetch is awaited (`refetchType: 'all'`) so Conta never shows the old address after success.

## Blocking questions
