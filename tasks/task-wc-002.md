# WC-002 — Password reset (e-mail → code → new password)

**Type:** code · **Mode:** full · **Risk:** high (auth, secrets) · **Backend:** existing (`../backend/docs/api/auth.md`, `users.md`)
**Mobile reference:** MOB-006 — `../mobile/src/modules/auth` ForgotPassword, ResetCode, NewPassword; rules in `../mobile/.claude/skills/ctx-feature-auth-screens/SKILL.md` › "VerifyEmail e reset".

## Scope
- Link "Esqueci minha senha" on Entrar → `/esqueci-senha` (e-mail) → `/esqueci-senha/codigo` (code with **OtpField from WC-015** + resend with cooldown) → `/esqueci-senha/nova-senha`.
- 202 is the same for any e-mail (never reveal if the account exists). `reset_token` only in navigation state (never URL, storage or query cache); reload on the last step → back to the first step with a notice.
- Success → Entrar with a notice and the e-mail prefilled; `INVALID_RESET_TOKEN` → first step with a message.
- Password never trimmed (6–128 raw). Mutations with password/code/token: `gcTime: 0` + `reset()` in `finally` (same as mobile MOB-025); test that no secret stays in the mutation cache.
- Reuse `useCodeForm` / `useResendCountdown`; paths in `src/navigation/paths.ts`; public routes.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Three steps working against the contract (HTTP mocked in tests), all errors mapped (422 fields, 429 Retry-After, network)
- [ ] No secret in URL, storage or React Query cache (tests)
- [ ] Layout = auth card of Entrar at every width
- [ ] lint, typecheck, test, build green
