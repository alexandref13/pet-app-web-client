# WC-010 — Change e-mail (password → code)

**Type:** code · **Mode:** full · **Risk:** high (auth) · **Backend:** `users.md`/`auth.md`
**Mobile reference:** MOB-009 — `../mobile/src/modules/auth` ChangeEmail, ChangeEmailCode; `ctx-feature-auth-screens` › "Alterar e-mail logado".

## Scope
- From Conta: `/conta/email` (new e-mail ≠ current, current password) → `/conta/email/codigo` (**OtpField** from WC-015 + resend cooldown).
- 202 → code step; after 202 clear only the password. Confirm → new session (both tokens), invalidate `/me`, back to Conta with a notice.
- `409 EMAIL_ALREADY_IN_USE` → back to step 1 with the message; 422 to fields; 429 Retry-After. Secrets: `gcTime: 0` + `reset()`.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Both steps and all errors covered by tests; no secret left in caches
- [ ] lint, typecheck, test, build green
