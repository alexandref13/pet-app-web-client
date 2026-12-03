# WC-014 — Apply the Web-client v1 design (Figma), mobile-first — light mode only

**Type:** code (UI) · **Mode:** full · **Risk:** normal (no API, auth or schema change) · **Backend:** none
Backlog: this is **D2 · Design** in `tasks/BACKLOG.md` (it was called WC-D there).

## Product decision (user, 2026-12-15)
The Web-client v1 design validated in Figma is approved. Apply it **mobile-first**, **light mode only**. Pay close attention to **responsiveness** and **accessibility**. This lifts the CLAUDE.md rule "Visual: … não aplicar sem pedido do usuário" for this task.

## Design source (read from disk — do not call the Figma MCP, the Starter plan limit runs out)
- Figma file "Pet App — Web-client v1 (validação)", fileKey `70VnGHnHvOTE2otNkSwi5K`, built from `../design/web-client-v1/`.
- `../design/web-client-v1/README.md` — screens, routes, layout rules per width, proposed component list. **Read it first.**
- `base.css` — tokens with the same semantic names as `src/shared/theme/tokens.css` (values from Mobile v1), breakpoints, component styles.
- `fundamentos.html` — colors, type (Inter), breakpoints, spacing, components. `screens-a.html`, `screens-b.html` — one `<section class="screen" data-name data-route data-sizes>` per screen; the same markup serves 390 / 768 / 1440 via `@container`.
- `dist/claro.html` is the generated light output (≈400 KB: read sections, not the whole file). Ignore `dist/escuro.html`.
- Icons: `../design/mobile-v1/build.py` (`load_icons` in `../design/web-client-v1/build.py` for web-only ones).

## Scope
1. **Tokens:** `src/shared/theme/tokens.css` takes the design's **light** values (names stay). Inter is already a dependency (`@fontsource-variable/inter`); wire the type scale from the design.
2. **Light only:** remove the dark theme from the UI — no `ThemeControl` in the header, no `prefers-color-scheme: dark` switch, `color-scheme: light`. Drop or neutralise the `[data-theme='dark']` block and the theme sync/init script so the site never renders dark; adjust/remove the tests that cover dark mode. Keep the code simple enough that a later "dark mode" task can add it back (record what was removed in the QA report).
3. **Layout** (`src/navigation/SiteLayout`): design rules from the README —
   - < 768: short header + **bottom tab bar** (Início, Explorar, Agenda, Pets, Conta);
   - ≥ 768: tabs become **header links**, **site footer** appears, cards in 2 columns;
   - ≥ 1024: search slot in the header (visual only if there is no search feature yet — do not fake behaviour), side columns where a page has them;
   - stops growing at 1200.
   Breakpoints 768 / 1024 / 1200 from `src/shared/theme/breakpoints.ts`, CSS mobile-first with `@media (min-width: …)`.
4. **Existing screens** get the design: 01 Entrar (`/entrar`), Criar conta (`/criar-conta`, same visual language as Entrar), Confirmar e-mail (code screen), 02 Início (only the parts that exist today — greeting and confirm-e-mail shortcut; no fake appointments or store showcase), and the placeholders of Explorar/Agenda/Pets/Conta (use the design's empty-state component).
5. **Shared components** (`src/shared/components`): restyle those used today (Button, ButtonLink, TextField, PhoneField, SelectField, Dialog, ConfirmDialog, EmptyState, ErrorState, Loading, FormAlert, StatusBadge, Thumbnail, PhotoField…) to the design. Create **only** the new components the screens above use (e.g. SiteHeader, TabBar, SiteFooter). The booking components in the README (StoreCard, ServiceRow, DayPicker, SlotGrid, Stepper, ActionBar, Chip, Segmented, BottomSheet→Dialog) belong to WC-003…WC-012 and are built there, following this design.
6. **Behaviour does not change:** routes, forms, validation, API calls, auth flow.
7. Update `tasks/BACKLOG.md`: mark D2 done by WC-014 and note in each future task that it must follow `../design/web-client-v1` (light only).

## Responsiveness
- Mobile-first; check 320, 390, 768, 1024 and 1440 wide. No horizontal scroll at 320 px; no fixed widths that clip.
- Zoom to 200% and text-only enlargement must not break layout (WCAG 1.4.4 / 1.4.10 reflow).
- Bottom tab bar and any sticky bar respect `env(safe-area-inset-bottom)`; content is not hidden behind them.
- Touch targets ≥ 44×44 px on < 768.

## Accessibility (follow the `web-a11y` skill and `docs/padrao-de-codigo.md`)
- Contrast WCAG AA for the new palette (text ≥ 4.5:1, UI/large text ≥ 3:1); orange-on-white text/buttons must pass — adjust the shade or text color if not, and record it. Update `src/test/shared/theme/contrast.test.ts` to the new tokens.
- Landmarks (`header`, `nav` with `aria-label`, `main`, `footer`), one `h1` per page, skip link to main content.
- Tab bar / header links: current page with `aria-current="page"`; icons decorative (`aria-hidden`), labels visible.
- Visible focus ring (`:focus-visible`) on every interactive element; keyboard order logical; dialogs trap and return focus.
- Form errors linked with `aria-describedby`, announced; `prefers-reduced-motion` respected for transitions.

## Acceptance criteria
- [ ] Light tokens and type from the design applied; no dark theme reachable; no hard-coded colors outside `tokens.css` (css-guard test green)
- [ ] SiteLayout follows the < 768 / ≥ 768 / ≥ 1024 / 1200 rules
- [ ] Entrar, Criar conta, Confirmar e-mail, Início and the placeholders match the design frames, including loading/error/empty states
- [ ] Responsiveness checked at 320 / 390 / 768 / 1024 / 1440 (tests where possible + browser check by the QA)
- [ ] Accessibility items above covered; contrast test updated
- [ ] No behaviour change; tests updated only where markup changed; new tests for new components
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green (JS budget of the build still met)
- [ ] Proposed `docs/` changes listed in the QA report (agents do not edit `docs/`; CLAUDE.md "Visual" rule update proposed for the human)

## Orchestrator assumptions
- "Only light mode" = the site ships light-only for now; dark mode is a later task.
- New booking components are not built ahead of their screens (avoids dead code); WC-003+ build them from the same design.
