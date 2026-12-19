# QA — WC-002 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (106 files, 1178 tests) · build ✅ (JS 445 kB) · browser ✅

## Browser
Orchestrator checked at 375 px on the live backend: e-mail → code (auto-submit) → new password → sign in with the new password OK. On step 3 `history.state.usr` was null and local/session storage empty. Entrar shows "Esqueci minha senha" right-aligned and the success notice with the e-mail prefilled. Widths 320/768/1024/1440 and 200 % zoom not checked.

## Acceptance criteria
- [x] Forgot link, 3 routes, h1 and focus — tests + code reading
- [x] Request once, same 202 for any e-mail (no enumeration) — `use-forgot-password-form.ts` + tests
- [x] E-mail validation and 422 `email` — tests
- [x] Code step with `CodeForm`, 60 s resend, 429/503 handling — `use-reset-code-form.test.tsx`
- [x] Verified code replaces the step with `/esqueci-senha/nova-senha` — tests + integration
- [x] New-password validation and 422 fields — tests
- [x] 204 → `/entrar` replace, e-mail prefilled, notice — tests + browser
- [x] `INVALID_RESET_TOKEN`, 422 only on `reset_token`, local expiry → restart with notice — `use-new-password-form.test.tsx`
- [x] Reload on step 3 / direct step 2 redirects — page tests
- [x] No secrets in URL, `history.state`, storage, mutation cache — integration test (real BrowserRouter) + `expectNoSecretsInMutationCache` + browser
- [x] Signed-in user opening `/esqueci-senha*` → AfterSignInRedirect — `RootRouter.test.tsx`
- [x] Layout at 375 px — browser; other widths not checked
- [x] lint, typecheck, test, build green

## Required fixes
None.

## Important
None.

## Suggestions
- 🟢 `src/modules/auth/controllers/use-new-password-form.ts` — Back from step 3 to step 1 keeps the grant in the flow state; clear it when step 1 mounts.
- 🟢 `src/modules/auth/presentation/components/NewPasswordForm/NewPasswordForm.tsx` — some password managers ignore `<input hidden>`; consider a visually hidden `aria-hidden` input if saving fails.
- 🟢 `src/test/navigation/RootRouter.test.tsx:27-30` — title table says "Recuperar senha" for all three steps; real h1s differ.

## Learnings for context
- `reset_token`/`expiresAt` live only in `PasswordResetFlow` React state via Outlet context — `src/modules/auth/controllers/use-password-reset-flow.ts`
- 422 order in step 3: known fields first, then `hasApiErrorField('reset_token')` → restart — `src/modules/auth/controllers/use-new-password-form.ts`
- Sensitive mutations use `gcTime: 0` + `reset()` in `finally`; test with `expectNoSecretsInMutationCache` — `src/test/support/mutation-cache.ts`
- Step 3 decides "has grant" once on mount to avoid a redirect race after `clearGrant()` — `src/modules/auth/controllers/use-new-password-form.ts`
