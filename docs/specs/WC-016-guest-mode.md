# WC-016 — Guest mode: public Home, Explore and store pages; sign-in asked only when needed

## Goal
With no session the site opens in `SiteLayout` as a **guest** (not on Entrar). Início and Explorar are public; Agenda, Pets, Conta and every account action ask the user to sign in ("Entre ou crie uma conta"). Signing in or signing up returns to the page of origin; sign-out and session loss land on guest Início. Same product rules as MOB-033.

## Acceptance criteria
- [ ] Given no stored refresh token, when any site URL opens, then the splash resolves with **0 HTTP requests** and the page renders inside `SiteLayout` (`/` → Início, `/explorar` → Explorar placeholder); unknown URLs → `/` (replace).
- [ ] Given a guest on `/agenda`, `/pets`, `/conta` or `/confirmar-email`, then the page keeps its `h1` (Agenda / Meus pets / Conta / Confirmar e-mail) and shows the inline LoginPrompt: `h2` "Entre ou crie uma conta", the reason message, links **Entrar** (primary) and **Criar conta** (secondary); no `/me` or other request runs.
- [ ] Given a guest, then the header shows a visible **Entrar** link (all widths, ≥ 44×44 px) instead of Sair; the tab bar keeps the 5 tabs; Início shows no greeting/e-mail notice and a compact LoginPrompt card (`home`).
- [ ] Given a guest on page X (path + search), when they activate Entrar (prompt or header) and sign in, then they land on X (replace). Same through Criar conta → sign-up → "Confirmar e-mail", whose "Agora não" and success button (label "Continuar") go to X; without a return path they go to `/` as today.
- [ ] Given a guest who goes Entrar ↔ Criar conta via the footer links, or a sign-up whose auto login fails (back to Entrar with e-mail + notice), then the return path is kept.
- [ ] Given a return path that is not a string, not same-origin, starts with `//` or `/\`, or whose pathname is not in the returnable list (auth routes, `/confirmar-email`, unknown paths), then it is ignored and the user goes to `/`. The return path is only read from navigation state, never from the URL.
- [ ] Given an authenticated user, when `/entrar`, `/criar-conta` (and WC-002's `/esqueci-senha*`) open, then `AfterSignInRedirect` handles them (no auth page inside the session).
- [ ] Given a signed-in user on any page, when they sign out, the refresh is rejected (`expired`) or another tab removes the token, then they land on `/` as a guest (replace); after `expired` Início shows the info alert "Sessão expirada. Faça login novamente." once.
- [ ] Given guest mode, when anything calls a non-public route through `httpClient`, then it rejects locally with `SESSION_REQUIRED` (`status: null`), the adapter is never called, no refresh/`clearSession`/retry; public routes go without `Authorization`. `errorReporter.setUser` is never called.
- [ ] Given `useAccountGate().requireAccount(reason, action)`: authenticated → runs `action`; guest → opens the LoginPrompt dialog (bottom sheet < 768, centered ≥ 768) with Entrar, Criar conta, Agora não; Esc/Agora não close and focus returns to the opener; Entrar/Criar conta carry the current page as return path.
- [ ] Keyboard/screen reader: prompt title is a heading, buttons are links with accessible names, dialog labelled by its `h2`, initial focus on Entrar, visible focus; 320 px has no horizontal scroll (prompt card, sheet, header with Entrar); 200% zoom reflows.
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green.

## Scope
**In:** single route tree with guards; `RequireAccount` + inline `LoginPrompt`; `useAccountGate` + `LoginPromptDialog` (+ Dialog `sheet` variant); return path; guest header/Home; go-home on session end; `SESSION_REQUIRED` guard; tests; `ctx-feature-auth-session` notes for curation.
**Out:** Explorar/store/service pages (WC-003/004 — they add their routes outside `RequireAccount` and to the returnable list); booking/pet actions (WC-005/008 consume `useAccountGate`); auto-resuming the blocked action; return path through "Esqueci minha senha"; changes to `docs/`.

## Context used
- `ctx-convencoes`: links by prop in `shared/` (no `paths`); `ButtonLink` for navigation; `Dialog` focus rules; `@media` only `breakpoints.ts` literals.
- `ctx-dominio`: end reason only `expired`; public routes mirror the mobile list.
- `ctx-feature-auth-session`: `AfterSignInRedirect` decides once at mount; Login reads `{ email, notice }` from state.
- `ctx-feature-layout-theme`: SiteHeader/AuthCard; "BottomSheet → Dialog" pending; sticky tab bar + safe area.
- MOB-033 (`../mobile/docs/specs/MOB-033-guest-mode.md`, mobile `ctx-feature-session`): guest = `unauthenticated`, `hasSession` guard + `SESSION_REQUIRED`, copy, `enabled` on `/me`, guest inventory.
- In flight: WC-002's `/esqueci-senha*` parent route (`PasswordResetFlow`) goes into the `GuestOnly` group of `RootRouter` instead of `PublicRoutes` (same element/children); its "signed-in → AfterSignInRedirect" AC is met by the guard. WC-015 only touches `CodeForm`/`OtpField`, not edited here.

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/navigation/RootRouter.tsx` | `unknown` → Splash; else one `<Routes>`: guest-only group (`GuestOnly`: login, register; WC-002 adds forgot) · `SiteLayout` (home, explore public; agenda/pets/account/verifyEmail inside `RequireAccount`) · `*` → `/`; calls `useGoHomeOnSessionEnd` |
| delete | `src/navigation/PublicRoutes.tsx`, `src/navigation/PrivateRoutes.tsx` | merged into `RootRouter` |
| create | `src/navigation/GuestOnly.tsx` | `<Outlet/>` for guests; authenticated → `AfterSignInRedirect` |
| edit | `src/navigation/AfterSignInRedirect.tsx` | reads return path once at mount; verify-e-mail state gains `returnTo` |
| create | `src/navigation/return-path.ts` | `toReturnPath(location)`, `readReturnPath(state)`, `RETURNABLE_PATTERNS`, `ReturnPathState = { from?: string }` |
| create | `src/navigation/RequireAccount.tsx` | props `title`, `reason`, `children`; guest → `Page` + `LoginPrompt` with links to login/register carrying `{ from }` |
| create | `src/navigation/use-account-gate.ts`, `src/navigation/LoginPromptDialog.tsx` | gate hook + dialog for actions |
| create | `src/navigation/use-go-home-on-session-end.ts` | store subscription: `authenticated` → not authenticated ⇒ `navigate(paths.home, { replace: true })` |
| create | `src/shared/components/LoginPrompt/LoginPrompt.tsx` (+ css) | presentational: `reason`, `compact?`, `loginLink`/`registerLink` (`LinkProps`), `headingLevel?` |
| create | `src/shared/helpers/login-prompt.ts` | `LoginPromptReason`, `LOGIN_PROMPT_TITLE`, `LOGIN_PROMPT_COPY`, button labels |
| create | `src/shared/helpers/session-end-messages.ts` | `SESSION_END_MESSAGES` (moved from `use-login-form.ts`) |
| edit | `src/shared/components/Dialog/Dialog.tsx` + `.module.css` | `variant: 'sheet'` (bottom sheet < 768, `.dialog` ≥ 768) |
| edit | `src/store/use-session-store.ts` | `selectIsAuthenticated` |
| edit | `src/data/datasource/{session-bridge,http-client,api-error}.ts`, `src/app/setup-session-bridge.ts` | optional `hasSession`; request guard; `SESSION_REQUIRED` |
| edit | `src/data/queries/use-me-query.ts` | `enabled?` option |
| edit | `src/modules/home/controllers/use-home.ts`, `HomePage.tsx` | guest: no `/me`, compact prompt, one-shot expired alert |
| edit | `src/navigation/SiteLayout/SiteHeader.tsx` (+ css, `layout-texts.ts`) | guest → `ButtonLink` "Entrar" with `{ from }` |
| edit | `src/modules/auth/controllers/use-{login,register,verify-email}-form.ts`, `{Login,Register,VerifyEmail}Page`, `AuthCard` | forward `from`; verify "Continuar" → `returnTo`; AuthCard logo → Início (`homeTo` prop) |

## Solution design
- **Status:** no new value; guest = `unauthenticated` (MOB-033 A1). `useClearCacheOnSessionEnd` unchanged. Boot without token already sets `unauthenticated` with no network.
- **Routes:** one tree so a cross-tab sign-in, sign-out or expiry swaps guards in place without losing the URL. `RequireAccount` renders children only when authenticated, so private queries never mount for guests. `PlaceholderPage` stays for agenda/pets/account/explore.
- **Return path:** `toReturnPath` = `pathname + search` of the current location (hash dropped). Sent only as navigation state `{ from }` on links to Entrar/Criar conta. `readReturnPath` (type check → `new URL(value, location.origin)` same origin → no `//`/`\` prefix → pathname matches `RETURNABLE_PATTERNS` via `matchPath`, `end: true`) returns the path or `null`. Patterns now: home, explore, agenda, pets, account. `AfterSignInRedirect` (mounted in place at `/entrar` or `/criar-conta` when status flips) reads `useLocation().state` once in `useState`: verify pending → `/confirmar-email` with `{ codeJustSent, returnTo }`; else `returnTo ?? '/'`, always `replace`.
- **Session end:** `useGoHomeOnSessionEnd` subscribes like `use-clear-cache-on-session-end.ts`; ignores `unknown → unauthenticated` (boot). Home (guest) reads `endReason` once at mount, shows `FormAlert` info with `SESSION_END_MESSAGES[reason]`, then `dismissEndReason()`.
- **Guard (safety net):** request interceptor, before attaching the token: route not public and `bridge.hasSession?.() === false` → reject `ApiError({ status: null, code: SESSION_REQUIRED, message: 'Entre na sua conta para continuar.' })`. `hasSession` optional (test bridges keep compiling); `setupSessionBridge` sets `status === 'authenticated'`. `status: null` is reportable: guard tripped = bug. Refresh/logout use `authHttpClient` (unaffected).
- **`/me` readers:** `useHome` passes `enabled: isAuthenticated`; `isLoading` must be `isAuthenticated && me.isPending` (disabled queries stay `pending`). `refetch()` ignores `enabled`: guest Home exposes no retry.
- **Copy** (title always "Entre ou crie uma conta"; from MOB-033): `home` "Entre para agendar serviços e cadastrar seus pets."; `agenda` "Entre na sua conta para ver seus agendamentos."; `pets` "Entre na sua conta para ver e cadastrar seus pets."; `petForm` "Para cadastrar um pet, entre na sua conta ou crie uma."; `booking` "Para agendar um serviço, entre na sua conta ou crie uma."; `account` "Entre para ver seu perfil e seus endereços."; `verifyEmail` reuses `account`.
- **LoginPrompt (inline):** `EmptyState` with the `user` nav icon, `action` slot = the two `ButtonLink`s. `compact` = card inside Início (`h2`). Phone: links stacked full width (min-height 44 px); ≥ 768 side by side, card `max-width` centered. No dismiss (tabs leave it).
- **LoginPromptDialog (actions):** `Dialog variant="sheet"`, title = prompt title, message, Entrar, Criar conta, `Button quiet` "Agora não"; `closeOnBackdropClick`. Sheet CSS: base = full width at the bottom, top radius, `max-height: 90dvh`, scrolls inside, padding-bottom adds `env(safe-area-inset-bottom)`; `@media (min-width: 768px)` = centered `.dialog`. No motion. `useAccountGate` returns `{ isGuest, requireAccount, dialogProps }`; the page renders `<LoginPromptDialog {...dialogProps} />`.
- **Header (guest):** the Sair button + `ConfirmDialog` render only when authenticated; guest gets `ButtonLink` "Entrar" (label visible at all widths). 320 px: logo + Entrar fit with no overflow.

## Consumed API contract
None new. Guests may only use routes in `src/data/datasource/public-routes.ts` (mirror of `../backend/docs/api/auth.md`, `stores.md`, `services.md`; same list as mobile). This task triggers none of them (Explorar is still a placeholder).

## Implementation steps
1. `SESSION_REQUIRED`, `hasSession`, guard, `selectIsAuthenticated` (+ tests).
2. `return-path.ts`, `GuestOnly`, `RequireAccount`, `RootRouter` single tree, `useGoHomeOnSessionEnd`; delete Public/PrivateRoutes; fix suites that expected Entrar for `unauthenticated`.
3. LoginPrompt, copy, Dialog `sheet`, `useAccountGate`/`LoginPromptDialog`.
4. Header, Home, auth pages/controllers (return path, verify-e-mail `returnTo`).
5. Guest request inventory test last.

## Expected tests (`src/test/`)
- `data/datasource/http-client.test.ts`: guest + protected → `SESSION_REQUIRED`, adapter not called, no refresh/clear; guest + public → no `Authorization`; bridge without `hasSession` → old behaviour. `app/setup-session-bridge.test.ts`: `hasSession` follows status.
- `navigation/return-path.test.ts`: valid paths with search; rejects non-string, `//evil.com`, `/\evil`, `https://evil.com/pets`, `/entrar`, `/criar-conta`, `/esqueci-senha`, `/confirmar-email`, unknown path.
- `navigation/RootRouter.test.tsx`: guest cold start → Início in layout; `/agenda|/pets|/conta|/confirmar-email` → prompt with correct h1/h2 and link targets/state; unknown → `/`; authenticated `/entrar` → `/`.
- `navigation/RootRouter.integration.test.tsx` (fake datasources): `/pets` → Entrar → login → `/pets`; prompt → Criar conta → sign-up → Confirmar e-mail → "Agora não" → origin; Entrar ↔ Criar conta keeps origin; sign-out from `/pets` → `/` guest; refresh rejected → `/` + expired alert once; other tab removes token → guest `/` with no requests (rewrites the current "volta ao login" case).
- `navigation/use-account-gate.test.tsx` + `LoginPromptDialog.test.tsx`: authenticated runs the action; guest opens the dialog, Esc/Agora não close and restore focus, links carry `from`.
- `shared/components/LoginPrompt/LoginPrompt.test.tsx` (copy per reason, heading level, link names); `Dialog.test.tsx` (`sheet` class); `css-guard` green.
- `navigation/SiteLayout/SiteHeader` guest Entrar vs Sair; narrow viewport: CSS-module assertion that the base (phone) rules of the prompt actions and `.sheet` are stacked/bottom and the 768 `@media` block holds the row/centered rules.
- `modules/home`: `use-home` guest → no `meRepository.get`, `isLoading` false; `HomePage` guest card.
- New `navigation/request-inventory-guest.test.tsx` (`support/request-budget.tsx`): boot + visiting all 6 site URLs as guest → 0 requests, `setUser` ×0.

## Risks
- Auth routing rewrite (high): a guard order mistake could show private content or loop. Mitigated by the integration and inventory tests.
- WC-002 merge: whoever lands second moves the `/esqueci-senha*` parent route into the `GuestOnly` group; `PublicRoutes.tsx` no longer exists.
- `<dialog>` stub in vitest does not show sheet layout: check 320/390/768/1024/1440 in the browser.

## Assumptions
- A1: Guest = `unauthenticated`; no `signedOutKey` — the single route tree plus `useGoHomeOnSessionEnd` replaces MOB-033's remount.
- A2: "Back to origin" = page, not the blocked action (MOB-033 A2). History keeps the origin entry; `/entrar` is replaced.
- A3: `/confirmar-email` for a guest shows the prompt (reason `account` copy), not a redirect.
- A4: The expired alert moves to guest Início (shown once, then dismissed); Entrar keeps its `endReason` code but in practice no longer shows it.
- A5: "Esqueci minha senha" does not carry the return path; after reset the user signs in and goes to `/`.
- A6: `useAccountGate` ships with no consumer in this task (Home has no account actions yet); WC-004/005/008 use it.
- A7: The AuthCard logo becomes a link to Início so a guest can leave Entrar without the browser Back.

## Blocking questions
