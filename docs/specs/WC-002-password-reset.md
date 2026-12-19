# WC-002 — Password reset (e-mail → code → new password)

## Goal
A signed-out customer who forgot the password asks for a code by e-mail, types it in the 6-box code field and sets a new password, then signs in with it. Same rules and texts as the mobile (MOB-006 / MOB-025), with the Entrar auth card layout at every width.

## Acceptance criteria
- [ ] Given Entrar, when the user activates "Esqueci minha senha" (link below the password, before "Entrar", keyboard reachable in that order), then `/esqueci-senha` opens with the h1 "Recuperar senha" and focus on the e-mail.
- [ ] Given a valid e-mail, when submitted, then `POST /auth/password-reset/request` runs once (double click/Enter ignored) and the browser goes to `/esqueci-senha/codigo` showing "Código enviado para <e-mail>" and the 202 `message` as an info alert — identical for registered and unknown e-mails.
- [ ] Given an empty/invalid e-mail, then no request is sent, the field shows "Informe o e-mail." / "Informe um e-mail válido." linked by `aria-describedby` and receives focus; a 422 `email` goes to the field the same way.
- [ ] Given the code step, then it uses `CodeForm` (OtpField from WC-015), the attempts hint and "Reenviar código em 0:59"; resend is enabled after 60 s (announced in `role="status"`) and calls `request` again, showing the new 202 message and restarting the 60 s.
- [ ] Given a wrong code (`400 INVALID_VERIFICATION_CODE`), then the API message appears on the code field and focus returns to it; 422 `code` → field; 429 → general alert with the wait ("Tente de novo em …"), and a 429 on resend locks the button for `Retry-After`; 503/network → general alert, the user stays on the step.
- [ ] Given a correct code, when verified (`200`), then the page is **replaced** by `/esqueci-senha/nova-senha` (Back never returns to the consumed code) with h1 "Nova senha" and focus on "Nova senha".
- [ ] Given the new-password step, when "Nova senha" or "Confirmar nova senha" are empty, outside 6–128 (raw length, spaces count) or different, then the field messages are "Informe a nova senha." / "A senha deve ter entre 6 e 128 caracteres." / "Confirme a nova senha." / "As senhas não conferem." and no request is sent; 422 `new_password*` → the matching field.
- [ ] Given valid passwords, when `POST /auth/password-reset/confirm` returns 204, then the browser replaces the step with `/entrar`, the e-mail is prefilled, focus is on "Senha" and the notice "Senha alterada. Entre com a nova senha." is announced.
- [ ] Given `400 INVALID_RESET_TOKEN` (or 422 only on `reset_token`), or the local 10-min expiry already passed at submit (no request sent), then the browser replaces the step with `/esqueci-senha`, e-mail prefilled, notice "Link de redefinição inválido ou expirado. Solicite um novo código.".
- [ ] Given a reload (or direct URL) on `/esqueci-senha/nova-senha`, then it redirects to `/esqueci-senha` with the notice "Por segurança, peça um novo código para redefinir a senha."; a direct URL on `/esqueci-senha/codigo` without an e-mail redirects to `/esqueci-senha` (no notice).
- [ ] Given the whole flow, then `reset_token`, code and passwords never appear in the URL, `window.history.state`, `localStorage`/`sessionStorage` or the React Query mutation cache (tested with `expectNoSecretsInMutationCache` after success and after error on each step).
- [ ] Given a signed-in session, when any `/esqueci-senha*` URL is opened, then `AfterSignInRedirect` handles it (no reset pages inside the site layout).
- [ ] Given widths 320/390/768/1024/1440 and 200 % zoom, then the three steps match the Entrar `AuthCard` (single column < 1024, orange panel ≥ 1024), no horizontal scroll at 320, every interactive target ≥ 44×44 px under 768; one h1 per page and `document.title` = h1.
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green.

## Scope
**In:** forgot link on Entrar; 3 public routes and pages; data layer for the 3 endpoints; new-password validators; test helper for the mutation cache.
**Out:** "Manter conectado" checkbox from the design; changing password while signed in (`PUT /me/password`, other task); changes to `OtpField`/`CodeForm` internals (WC-015); lazy-loading public pages.

## Context used
- `ctx-feature-auth-session`: public routes in `PublicRoutes.tsx`, Login reads `{ email, notice }` from navigation state and focuses the password; `useCodeForm`/`useResendCountdown` were written for this reuse.
- `ctx-convencoes`: components get links by prop (never import `paths`); controllers check errors only via `shared/helpers/has-api-error-code`; mapper fails closed; `ref` guard against double submit.
- `ctx-dominio`: 202 never reveals the account; code 6 digits, spaces removed, leading zeros kept; 429/503 with `Retry-After`; password never trimmed.
- `ctx-feature-layout-theme`: `AuthCard` (own h1 + `useDocumentTitle`), mobile-first breakpoints, `--touch-target`.
- Mobile MOB-006/MOB-025 (`../mobile/.claude/skills/ctx-feature-auth-screens` › "VerifyEmail e reset"): `use-{forgot-password,reset-code,new-password}-form.ts`, `toResetGrant` (`expiresAt` from `expires_in`), local expiry check, texts above, `src/test/support/mutation-cache.ts`.

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/navigation/paths.ts` | `forgotPassword: '/esqueci-senha'`, `resetCode: '/esqueci-senha/codigo'`, `newPassword: '/esqueci-senha/nova-senha'` |
| edit | `src/navigation/PublicRoutes.tsx` | parent route `paths.forgotPassword` → `PasswordResetFlow` with index + 2 children |
| edit | `src/modules/auth/presentation/components/LoginForm/LoginForm.tsx` (+ css) | prop `forgotPasswordTo`; `ButtonLink variant="quiet"` "Esqueci minha senha", aligned to the end, between password and submit |
| edit | `src/modules/auth/presentation/pages/LoginPage/LoginPage.tsx` | pass `paths.forgotPassword` |
| create | `src/modules/auth/presentation/pages/PasswordResetFlow/PasswordResetFlow.tsx` | renders `<Outlet context>` holding the in-memory grant |
| create | `src/modules/auth/controllers/use-password-reset-flow.ts` | `PasswordResetGrant` state (`email`, `resetToken`, `expiresAt`) + typed `useOutletContext` reader |
| create | `src/modules/auth/presentation/pages/{ForgotPasswordPage,ResetCodePage,NewPasswordPage}/` (+ `.module.css` only if needed) | the 3 pages on `AuthCard` |
| create | `src/modules/auth/presentation/components/{ForgotPasswordForm,NewPasswordForm}/` | e-mail form; two `PasswordField` + hidden username |
| create | `src/modules/auth/controllers/use-{forgot-password,reset-code,new-password}-form.ts` | ports of the mobile controllers |
| create | `src/modules/auth/data/dtos/password-reset-dto.ts`, `data/models/password-reset.ts` | request/verify/confirm DTOs; `ResetGrant`, `ConfirmPasswordResetInput` |
| edit | `src/modules/auth/data/datasource/auth-api-datasource.ts`, `data/repository/auth-api-repository.ts` | `requestPasswordReset`, `verifyResetCode`, `confirmPasswordReset`; `toResetGrant(dto, now)`, confirm DTO mapper |
| create | `src/modules/auth/data/queries/use-{request-password-reset,verify-reset-code,confirm-password-reset}-mutation.ts` | verify/confirm with `gcTime: 0` |
| edit | `src/modules/auth/service/auth-validation.ts` | `validateNewPassword`, `validateNewPasswordConfirmation` |
| create | `src/test/support/mutation-cache.ts` | `expectNoSecretsInMutationCache(client)` (port of the mobile helper, RTL `act`) |

## Solution design
- **Routes.** Nested under `paths.forgotPassword` in `PublicRoutes` (absolute child paths from `paths`). `PasswordResetFlow` keeps `grant` in `useState` and passes `{ grant, setGrant, clearGrant }` by Outlet context; it unmounts when the user leaves the flow, so the token dies with it. No layout markup of its own.
- **Where each value lives.** E-mail + 202 notice for the code step: navigation state (`navigate(paths.resetCode, { state: { email, notice } })`), so a reload on the code step still works. `reset_token`/`expiresAt`: only in the flow's React state, never in navigation state (the browser keeps `history.state` across reloads). Step 1 reads `{ email?, notice? }` from navigation state (invalid token, reload notice); readers validate types like `readLoginState` in `use-login-form.ts`.
- **Step 1** `useForgotPasswordForm`: RHF + `validateEmail`, trims the e-mail, `ref` guard, 422 `email` via `applyApiFieldErrors`, other errors → `getErrorMessageWithRetry` in `FormAlert`. Repository returns the 202 `message` with the backend text as fallback (same pattern as `RESEND_CODE_FALLBACK_MESSAGE`). Not replace: Back from the code step returns here.
- **Step 2** `useResetCodeForm`: thin wrapper over `useCodeForm` (`codeJustSent` true); `submitCode` = verify `mutateAsync` + `reset()` in `finally`; on success `setGrant(...)` then `navigate(paths.newPassword, { replace: true })`. `resendCode` = request mutation. The page mirrors `VerifyEmailPage` composition (intro with the e-mail in `<strong>`, info alert = latest resend notice or the step-1 notice, error alert, `CodeForm submitLabel="Verificar código"`), inside `AuthCard`; footer link "Voltar para entrar" (`ButtonLink quiet`).
- **Step 3** `useNewPasswordForm`: port of mobile `use-new-password-form.ts` (exported constants `PASSWORD_CHANGED_NOTICE`, `INVALID_RESET_NOTICE`, `RESET_RESTART_NOTICE`); confirmation validated against the current `newPassword`; before the request, `now() >= expiresAt` → restart; `catch` order: `INVALID_RESET_TOKEN` → 422 (`newPassword`, `newPasswordConfirmation`; only `reset_token` → restart) → general. `confirm.reset()` in `finally`; `clearGrant()` on success and on restart. Page guard: no grant → `<Navigate replace>` to step 1 with `RESET_RESTART_NOTICE`.
- **Mapper** `toResetGrant`: non-object body, non-string/empty `reset_token` or non-positive `expires_in` → `ApiError` `INVALID_RESPONSE` (fail closed). Confirm DTO sends the token as received and both passwords untouched.
- **Form fields.** `PasswordField` with `autoComplete="new-password"`; a `hidden` input `autoComplete="username"` with the e-mail so password managers save the right account (not focusable, not announced). Labels "Nova senha" / "Confirmar nova senha"; submit "Salvar nova senha".
- **Layout.** All three pages use `AuthCard` (titles "Recuperar senha", "Digite o código", "Nova senha"; subtitle on step 1: "Informe o e-mail da sua conta. Se ele estiver cadastrado, enviaremos um código."). Footer "Lembrou a senha?" + `ButtonLink secondary` "Entrar" on step 1. New CSS only for the forgot link row (base = phone, no fixed widths, `@media` only from `breakpoints.ts`).
- **Accessibility.** One h1 per page; `aria-labelledby="page-title"` on forms; errors via `TextField`/`PasswordField` `aria-describedby`; async results announced by `FormAlert` (`role="alert"`) and the resend `role="status"`; focus moves to the first field on each step (`autoFocus`), to the invalid field on errors.

## Consumed API contract
Source: `../backend/docs/api/auth.md` § Password reset and § Rate limiting (public routes, already in `src/data/datasource/public-routes.ts`).
| Method / route | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `POST /auth/password-reset/request` | public | `{ email }` | `202 { message }` — same for any e-mail; e-mail sent only if account exists and last code > 60 s | `400 MALFORMED_REQUEST`, `422 email`, `429` per IP (`Retry-After`) |
| `POST /auth/password-reset/verify` | public | `{ email, code }` (`^[0-9]{6}$`, not trimmed by server) | `200 { reset_token (43 chars), expires_in: 600 }`; code consumed | `400 INVALID_VERIFICATION_CODE` (all failures, same body), `422 email/code`, `429` (10 failures/e-mail/15 min or per IP), `503` busy, not counted |
| `POST /auth/password-reset/confirm` | public | `{ reset_token, new_password, new_password_confirmation }` (6–128, exact) | `204`; all sessions revoked, e-mail marked verified | `400 MALFORMED_REQUEST`, `400 INVALID_RESET_TOKEN`, `422 reset_token/new_password/new_password_confirmation` (does not consume token), `429` per IP, `503` (retry with same token) |

## Expected tests
- `auth-validation.test.ts`: new validators (empty, 5/6/128/129 raw chars, spaces counted, mismatch).
- `auth-api-datasource.test.ts` / `auth-api-repository.test.ts`: 3 routes and bodies; e-mail trimmed, passwords untouched; `toResetGrant` → `expiresAt = now + 600 000`; fail-closed cases; 202 message fallback.
- `use-forgot-password-form.test.tsx`: trims e-mail, one request on double submit, navigates with `{ email, notice }`, 422 field, 429 message; prefill + notice from state.
- `use-reset-code-form.test.tsx`: verify → `setGrant` + replace navigation; `INVALID_VERIFICATION_CODE` on field; resend calls request and restarts 60 s; 429 on resend locks for Retry-After; no secrets in mutation cache after success and error.
- `use-new-password-form.test.tsx`: success → `/entrar` with email + notice; `INVALID_RESET_TOKEN` and `reset_token`-only 422 → step 1 with notice; expired grant sends nothing; 422 fields; 503 general; grant cleared; no secrets in mutation cache.
- Pages: one h1 each, titles, focus on first field, alerts rendered; `NewPasswordPage` without grant redirects with the restart notice; `ResetCodePage` without e-mail redirects.
- `LoginForm.test.tsx` / `LoginPage.test.tsx`: link present with the right `href`, tab order e-mail → senha → link → Entrar.
- `RootRouter.integration.test.tsx` (fake datasources): full flow → Entrar prefilled with notice; after it, URL, `window.history.state`, `localStorage`, `sessionStorage` contain no token/code/password; signed-in user opening `/esqueci-senha` lands on `/`.
- CSS (read the `.module.css` like `SiteLayout.test.tsx`): forgot link row has no fixed width and the link keeps `--touch-target` in the base (phone) rules; any new `@media` only at allowed breakpoints (css-guard).

## Risks
- `setGrant` then `navigate` in the same handler: `NewPasswordPage` must see the grant on first render (both updates batch); covered by the integration test.
- WC-015 lands in parallel: if `CodeForm` props change, step 2 follows the new props; behaviour must stay identical to `VerifyEmailPage`.
- Success revokes every session of the account on other devices (backend effect; expected).

## Assumptions
- Link label "Esqueci minha senha" (mobile/task) instead of the design's "Esqueci a senha"; titles from the mobile stack.
- Reload notice text "Por segurança, peça um novo código para redefinir a senha." (new; mobile has no reload case).
- A code-step reload restarts the 60 s cooldown (server cooldown is 60 s anyway).
- 422 only on `reset_token` is treated as an invalid token (restart).
- Reset pages are eager imports, like Login/Register.

## Blocking questions
