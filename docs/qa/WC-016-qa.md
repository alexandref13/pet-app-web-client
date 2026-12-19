# QA — WC-016 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (112 files / 1309 tests) · build ✅ (JS 449 kB) · browser pending (orchestrator: 320/390/768/1024/1440, sheet + safe-area, header Entrar, 200% zoom)

## Acceptance criteria
- [x] Cold guest boot: 0 requests, pages inside `SiteLayout`, unknown → `/` — `RootRouter.tsx` single tree + `request-inventory-guest.test.tsx` (each URL, `userIds`/`captures` empty).
- [x] Guest on `/agenda|/pets|/conta|/confirmar-email` keeps h1 + inline LoginPrompt (h2, reason, Entrar primary / Criar conta secondary); children never mount — `RequireAccount.tsx`, `RootRouter.test.tsx`.
- [x] Header Entrar (visible label, `ButtonLink` primary, `min-height` button token) instead of Sair; 5 tabs; Início without greeting/e-mail notice + compact prompt — `SiteHeader.tsx`, `use-home.ts`, `HomePage.test.tsx`.
- [x] Return to origin after login, sign-up → verify-email ("Agora não"/"Continuar" via `leave`), default `/` — `AfterSignInRedirect.tsx`, `use-verify-email-form.ts`, integration tests.
- [x] Entrar ↔ Criar conta footer and failed auto-login keep `from` — `use-login-form.ts`/`use-register-form.ts` `returnState`, integration tests.
- [x] Return-path safety — `return-path.ts`: string + single leading `/` + no `/\` + same origin after `new URL` (tab/newline stripping covered: `/\t/evil.com`) + `matchPath(end: true)` on the normalized pathname; encoded variants (`/%2F%2Fevil`, `/%5Cevil`) and dot-segments to `/entrar` fall outside the list. Read only from `location.state`; `returnTo` re-validated in verify-email.
- [x] Authenticated on `/entrar`, `/criar-conta`, `/esqueci-senha*` → `AfterSignInRedirect` (`GuestOnly.tsx`, WC-002 parent route inside the group; reset-password integration test green).
- [x] Sign-out / `expired` / other tab → guest `/` (replace), boot ignored, no loop (Home is public) — `use-go-home-on-session-end.ts`; expired alert once — integration test.
- [x] `SESSION_REQUIRED` guard: after `isPublicRoute`, `hasSession() === false` → local `ApiError(status null)`, no adapter/refresh/clear; public routes strip `Authorization`; bridge without `hasSession` keeps old behaviour — `http-client.ts`, `http-client.test.ts`. `setUser` never called for guests (inventory test).
- [x] `useAccountGate`: authenticated runs action (reads store at click time); guest opens `LoginPromptDialog` (sheet), Esc/Agora não close and focus returns; links carry `from` — `use-account-gate.test.tsx`, `LoginPromptDialog.test.tsx`.
- [x] A11y in code: h2 heading, links with names, dialog `aria-labelledby` + `aria-describedby` (message), initial focus on Entrar, global `:focus-visible`; sign-out moves focus to the new header Entrar (`SiteLayout.test.tsx`). 320 px / 200% zoom: CSS is mobile-first (stacked actions, `.sheet` base bottom + `env(safe-area-inset-bottom)`, `@media (min-width: 768px)` centered) — visual check pending in browser.
- [x] lint, typecheck, test, build green.

## Implementer deviations (judged)
- `SignOutAction.tsx`: accepted — dialog state dies with the session; `focusAfterCloseRef` restores focus to header Entrar.
- Expired alert copied into local state (`use-home.ts` `useSessionEndNotice`): accepted — works for a Home already mounted at expiry; render-time `setState` is guarded.
- `Dialog.descriptionId`: accepted, generic and optional.
- Helper split `toSafeReturnPath` / `readReturnPath` / `toReturnPathState`: accepted; `toSafeReturnPath` is reused for `returnTo`.
- Verify-email `leave` + "Continuar": matches the AC.
- AuthCard logo link visible ≥ 1024 (two logos with the orange panel): accepted for keyboard reach; visual check in browser.

## Required fixes
None.

## Important
None.

## Suggestions
- 🟢 `src/data/repository/session-repository.ts` restore at boot can set `endReason: 'expired'` while the URL is `/agenda`; nothing consumes it until the guest later opens Início or Entrar, where "Sessão expirada" appears late. Consider dismissing it when boot lands on a page other than Início.
- 🟢 `src/test/modules/home/controllers/use-home.test.tsx` ("sair com o Inicio montado") logs an `act(...)` warning; wrap the session change in `act`.
- 🟢 `src/modules/auth/presentation/components/AuthCard/AuthCard.tsx:31` logo link name is just "Pet App"; an explicit name like the header's (destination Início) would be clearer to screen readers.

## Learnings for context
- The guest guard runs after the public-route check and only when the bridge exposes `hasSession`; `status: null` makes the response interceptor skip refresh — `src/data/datasource/http-client.ts`
- One route tree: `GuestOnly` (login/register/forgot) renders `AfterSignInRedirect` in place, `RequireAccount` swaps content for the prompt; `useGoHomeOnSessionEnd` only reacts to `authenticated → *` — `src/navigation/RootRouter.tsx`
- Return path is state-only `{ from }`, validated by `toSafeReturnPath` against `RETURNABLE_PATTERNS` (WC-003/004 must add their routes there) — `src/navigation/return-path.ts`
- `Dialog variant="sheet"` = bottom sheet < 768 with safe-area padding, centered box ≥ 768; `descriptionId` sets `aria-describedby` — `src/shared/components/Dialog/Dialog.module.css`
- Sign-out focus goes to the header Entrar through `ConfirmDialog.focusAfterCloseRef` — `src/navigation/SiteLayout/SignOutAction.tsx`
