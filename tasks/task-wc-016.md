# WC-016 — Guest mode: public Home, Explore and store pages; sign-in asked only when needed

**Type:** code (navigation + session) · **Mode:** full · **Risk:** high (auth) · **Backend:** none — catalog routes are already public
**Mobile reference:** MOB-033 (`../mobile/tasks/task-mobile-033.md`, `LoginPrompt` in `../mobile/src/shared/components/LoginPrompt`).
Resolves **D1** of `BACKLOG.md` the same way the user decided for the app (2026-12-05).

## Scope
- No session → the site opens in **SiteLayout as a guest** (not the Entrar page). Public: Início, Explorar, store profile, service detail, availability (read-only). `/entrar` and `/criar-conta` stay reachable and show the auth card.
- Agenda, Pets and Conta for a guest: the page shows a **LoginPrompt** ("Entre ou crie uma conta", buttons **Entrar** and **Criar conta**) in place of the content. Booking, "Cadastrar pet" and any other account action open the same prompt (BottomSheet < 768 → Dialog ≥ 768 per the design README).
- After signing in or creating an account from the prompt, go **back to where the user was** (return path in navigation state, validated against `paths` — never an open redirect). Keep the verify-e-mail redirect after sign-up (`AfterSignInRedirect`).
- Sign out and session loss → guest Início (not Entrar).
- Guest mode runs **no authenticated request** (/me, pets, appointments…; Sentry user id unset). No 401 → refresh loops. Tests prove it.
- Header for a guest: "Entrar" button instead of the account actions; tab bar keeps the 5 tabs.
- Update `PublicRoutes`/`PrivateRoutes`/`RootRouter` (one route tree with guards is fine — spec decides) and the ctx skill on session.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Without session: Início/Explorar public; Agenda/Pets/Conta show the prompt; both buttons work
- [ ] Sign-in/sign-up from the prompt returns to the page of origin (safe return path)
- [ ] Sign out / expiry → guest Início; no authenticated request in guest mode (tests)
- [ ] lint, typecheck, test, build green
