# WC-014 — Apply the Web-client v1 design (light only, mobile-first)

## Goal
The site uses the validated Web-client v1 look (Inter, orange for actions, red for errors only). It gets a mobile-first shell (tab bar under 768 px, header links and a footer from 768 px, a search slot from 1024 px, max width 1200 px) and ships in **light mode only**. Routes, forms, validation, API calls and the auth flow do not change.

## Acceptance criteria
- [ ] Given any page, when it loads (including with `petapp.theme=dark` in localStorage and an OS set to dark), then it renders light: `<html>` has no `data-theme`, `color-scheme` is `light`, and there is no theme control anywhere.
- [ ] Given `tokens.css`, then it holds only the light block, with the design values below, and `css-guard`, `contrast` and the new `light-only` test pass.
- [ ] Given width < 768, then the header shows the logo and an icon-only "Sair" button (accessible name "Sair", ≥ 44×44). The `nav "Abas"` tab bar is fixed at the bottom with 5 items (icon + visible label) above `env(safe-area-inset-bottom)`, and the last content is not hidden behind it.
- [ ] Given width ≥ 768, then the tab bar and its nav are gone (`display:none`), `nav "Menu principal"` shows Início, Explorar, Agenda, Pets and the Conta pill in the header (72 px tall), and `footer` (contentinfo) appears.
- [ ] Given width ≥ 1024, then the header shows the search slot (a link to Explorar), and the "Conta" and "Sair" labels become visible. Given width ≥ 1200, then the content stops growing at 1200 px and is centred.
- [ ] Given the current route, then its item in both navs has `aria-current="page"` (Início only on `/`), and nav icons are `aria-hidden`.
- [ ] Given a keyboard user, when they press Tab on any page, then the first stop is "Pular para o conteúdo", which moves focus to `main#main-content`. Every interactive element shows the focus ring, and focus order follows the visual order (header → main → footer / tab bar).
- [ ] Given `/entrar` and `/criar-conta` below 1024, then there is one column (logo, h1, subtitle, form, "ou" divider, outline link to the other page). From 1024, then there is an orange art panel on the left and the form on the right. The h1 is still the first heading, and there is one `<main>`.
- [ ] Given the login form, when the user toggles the eye button in the password field, then the input type switches. The name stays "Mostrar senha" and `aria-pressed` reflects the state.
- [ ] Given a field with an error, then the input has the danger border and `aria-invalid="true"`, and the message (with an `aria-hidden` icon) is linked by `aria-describedby`. FormAlert keeps `role="alert"`.
- [ ] Given `/confirmar-email`, then the loading, load-error (retry), code form and confirmed states use the new styles, and the content column is at most 440 px.
- [ ] Given `/` (Início), then the hero shows "Olá, {first name}!", the static headline and, if the e-mail is unverified, the info banner with the "Confirmar e-mail" link. The `h1` "Início" stays in the DOM, visually hidden. Loading and error keep `Loading` and `ErrorState`.
- [ ] Given Explorar, Agenda, Pets or Conta, then the placeholder shows the new EmptyState (decorative icon of the tab, h2 "Em breve", description).
- [ ] Given 320 px width, 200% zoom or text-only enlargement to 200%, then there is no horizontal page scroll and no clipped text (QA browser check at 320/390/768/1024/1440).
- [ ] Given `prefers-reduced-motion: reduce`, then no transition animates (global rule kept).
- [ ] `yarn lint`, `yarn typecheck`, `yarn test` and `yarn build` are green, and the JS budget is met (500 kB).

## Scope
**In:** light tokens and type, removal of the dark theme, SiteLayout shell (header, tab bar, footer), Entrar, Criar conta, Confirmar e-mail, Início, placeholders, and a restyle of the shared components used today. Also `tasks/BACKLOG.md` (D2 done by WC-014; every future WC follows `../design/web-client-v1`, light only).
**Out:** booking components (StoreCard, ServiceRow, DayPicker, SlotGrid, Stepper, ActionBar, Chip, Segmented, BottomSheet), real search, notifications/chat buttons, side columns (no page has one yet), copy changes, `docs/` and `CLAUDE.md` edits (proposals go in the QA report).

## Context used
- `ctx-feature-layout-theme`: SiteNav renders both menus (the CSS hides one); guards; tokens keep their names.
- `ctx-convencoes`: tokens only, `@media` literals from `breakpoints.ts`, Dialog/focus rules, tests in `src/test/`.
- `ctx-feature-auth-session`: AuthCard owns `<main>`; texts and flows of Entrar, Criar conta and Confirmar e-mail stay.
- `web-a11y`: contrast, landmarks, focus, 200% zoom. `ctx-dominio` was not needed (no domain change).
- Design: `../design/web-client-v1/README.md` (layout rules), `base.css`, `fundamentos.html`, `build.py` (`THEMES["claro"]`, `header()`, `tabbar()`, `FOOTER`, `LOGO`).

## Frame → code map
| Design (file · data-name / class) | Code |
|---|---|
| `screens-a.html` · "01 Entrar" (`.auth`, `.auth-art`, `.auth-form .inner`; `base.css` § auth) | `modules/auth/.../AuthCard` → layout of `LoginPage` |
| same frame, same language (no frame) | `RegisterPage` (+ `RegisterForm`, `PhoneField`) |
| no frame; form column of "01 Entrar" inside the shell | `VerifyEmailPage` + `CodeForm` |
| `screens-a.html` · "02 Início": hero only (gradient block, `.t15 muted` greeting, `.display`) | `modules/home/.../HomePage` |
| `build.py` `header()` / `base.css` § cabeçalho | `navigation/SiteLayout/{SiteLayout,SiteHeader}` + `SiteNav placement="header"` |
| `build.py` `tabbar()` / `base.css` § barra de abas | `SiteNav placement="tabs"` |
| `build.py` `FOOTER` / `base.css` § rodapé | new `SiteFooter` |
| "11 Meus pets" dashed card (`.card` dashed + `.ico-tile` 52 px) | `EmptyState` → `PlaceholderPage` |
| `fundamentos.html` · Componentes (`.btn-*`, `.input.*`, `.help.err`, `.banner.*`, `.badge.bd-*`) | `Button`, `ButtonLink`, `TextField`/`PhoneField`/`PasswordField`, `FormAlert`, `StatusBadge` |
| `base.css` `.sheet` ≥ 768 (centred dialog look) | `ConfirmDialog` (sign-out) |

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/shared/theme/tokens.css` | light block only (values below); primitives rebuilt from the design hues; `@media (min-width: 768px)` header 72 px; `@media (min-width: 1024px)` type scale |
| edit | `src/shared/theme/global.css` | body `--color-bg-page`; comments; keep focus ring, `.visually-hidden`, reduced motion |
| edit | `src/shared/theme/breakpoints.ts` | `{ md: 768, lg: 1024, xl: 1200 }`; drop `NARROW_QUERY`/`WIDE_QUERY` if unused |
| edit | `index.html` | remove the `theme-init` script; `color-scheme` meta → `light`; viewport `viewport-fit=cover` (needed for `env(safe-area-*)`) |
| edit | `src/app/App.tsx` | drop `useThemeSync` |
| delete | `src/app/ui-preferences/*`, `src/data/models/ui-preferences.ts`, `src/data/repository/ui-preferences-repository.ts`, `src/data/datasource/ui-preferences-storage.ts`, `src/shared/components/ThemeControl/*`, `src/navigation/use-viewport-band.ts`, `src/shared/utils/media-query.ts` (if no consumer is left) | dark theme and its plumbing |
| edit | `src/shared/components/Icon/icons.tsx` | remove `Sun/Moon/Monitor`; add `mail`, `lock`, `eye`, `eyeOff`, `alertCircle` (paths from `../design/mobile-v1/build.py` `ICONS`) |
| create | `src/shared/components/Logo/Logo.tsx` + css | mark (32 px, `--radius-md`, primary bg, white paw) + "Pet App"; `tone="onPrimary"` for the art panel; not a link (the parent wraps it) |
| edit | `src/navigation/SiteLayout/SiteLayout.tsx` + css | skip link, `SiteHeader`, `main`, `SiteFooter`, tab bar; flex column, footer at the bottom; no ThemeControl |
| create | `src/navigation/SiteLayout/SiteHeader.tsx` + css | Logo link to `/`, `SiteNav header`, search slot (≥ 1024), Sair button + ConfirmDialog (moved from SiteLayout) |
| edit | `src/navigation/SiteLayout/SiteNav.tsx` + css | header: `.nav-link` style; the Conta item becomes the account pill (circle with `user` icon + label, label visually hidden < 1024); tabs: `.tab` + `.pill` |
| create | `src/navigation/SiteLayout/SiteFooter.tsx` + css | ≥ 768 only; Logo + tagline; `nav "Rodapé"` with Agenda, Pets, Conta; "© {year} Pet App" |
| edit | `src/navigation/SiteLayout/layout-texts.ts` | search, footer and tagline texts |
| edit | `src/modules/auth/presentation/components/AuthCard/*` | becomes the 01 Entrar split layout (keeps its name and API) |
| edit | `LoginPage`, `RegisterPage`, `LoginForm`, `RegisterForm`, `PasswordField`, `CodeForm`, `VerifyEmailPage` (+ css) | footer → "ou" divider + outline `ButtonLink`; field icons; eye toggle; code input style |
| edit | `src/modules/home/presentation/pages/HomePage/*` | hero block |
| edit | `src/shared/components/Page/*` | `titleVisuallyHidden?` prop; h1 type scale; page padding (16/24/32) |
| edit | `src/shared/components/{Button,ButtonLink,TextField,PhoneField,FormAlert,EmptyState,ErrorState,Loading,ConfirmDialog,StatusBadge}/*` | restyle to the design (below); `EmptyState` gets an optional decorative `icon`; `TextField` gets an optional decorative leading `icon` |
| edit | `src/navigation/PlaceholderPage/PlaceholderPage.tsx` | passes the tab icon to EmptyState |
| edit | `src/app/SplashScreen/*` | Logo + Loading |
| edit | `tasks/BACKLOG.md` | D2 done (WC-014); a design note on WC-002…WC-012 |

`SelectField`, `TextAreaField`, `Dialog`, `Thumbnail`, `PhotoField`, `Pagination` and `ReadOnlyNote` are not used by any screen today: they only change through tokens (radius, heights, colours). No dedicated restyle.

## Solution design
- **Tokens (light, from `build.py` `THEMES["claro"]`).** These map 1:1 to existing names: bg-canvas, bg-surface, bg-subtle, bg-hover, bg-selected, text, text-muted, text-disabled, text-on-primary, border, primary, primary-hover, success/warning/info fg+bg, and overlay. New: `--color-bg-page` `#FAFAFB` and `--color-primary-fg` `#C2410C` (orange **text** and links, the active nav item). Names the design lacks keep a value: surface-raised/overlay `#FFFFFF`; primary-pressed a shade darker than hover (≥ 4.5 with white); `*-border` a light tint of each hue; `*-solid` = the matching fg; text-on-solid `#FFFFFF`; focus-ring = primary-fg. Shadows: md `0 8px 24px rgb(16 24 40 / .08)`, lg `0 24px 48px rgb(16 24 40 / .16)`.
- **Contrast fixes (deviations, record in QA).** The design's danger-fg `#D92D20` on danger-bg is ≈ 4.0:1 → use `#B42318`. The design's border-strong `#C9CED6` is ≈ 1.6:1 → use ≈ `#858B97` (≥ 3:1 on white). Form-control borders (input, checkbox) use border-strong; cards and dividers use border. Any other pair that fails in the test gets darkened the same way.
- **Measures.** Radius sm 8 / md 12 / new `--radius-btn` 14 / lg 16 / new `--radius-xl` 24. `--field-height` 48; new `--button-height` 48 and `--button-sm-height` 40; `--header-height` 56 → 72 from 768 (`--sticky-header-offset` follows; the old 768–1199 zeroing goes, because the header is sticky at every width). `--form-max-width` 440; `--touch-target` stays 44.
- **Type (Inter, 400–700; the design's 800 becomes 700).** `--font-display` 700 28/34 → 40/48 (≥ 1024); `--font-title` (h1) 700 24/32 → 30/38; `--font-subtitle` (h2) 700 20/28 → 22/30; new `--font-title-sm` (h3) 700 17/24; body 16/24; body-sm 14/20; label 600 14/20; caption 13/18; new `--font-overline` 700 12/16 (uppercase, tracking .06em). Tracking tokens per `base.css` § tipografia.
- **Components.** Button: primary = `.btn-p`, secondary = `.btn-o` (outline), quiet = `.btn-g` (primary-fg text), danger = `.btn-d` (outline, danger text). Use `min-height` (never `height`) so enlarged text grows. The double ring on solid buttons stays. ButtonLink follows the same variants. TextField: `.input` (radius-md, 1.5 px border-strong), focus = primary border + global outline, error = `.input.error` + `.help.err` with `alertCircle`. FormAlert = `.banner.err/.info`. StatusBadge = `.badge` + `bd-*` (icon and text kept). EmptyState = the dashed card from "11 Meus pets". ErrorState = `.card` with alert icon, text and a secondary retry button. Loading = primary spinner + visible text. ConfirmDialog: radius-xl, padding 24, shadow-lg, overlay token.
- **Shell.** The layout is a column (`min-height: 100dvh`). The header (bg-canvas, bottom border) is sticky. The container is `max-width: var(--content-max-width)` with padding 16 / 24 (≥ 768) / 32 (≥ 1024). The tab bar is fixed and `env(safe-area-inset-bottom)`-padded, and the layout keeps the existing bottom padding (tab bar + safe area) under 768. Both menus stay in the DOM, and the CSS hides one with `display:none`. The footer is `display:none` under 768. Footer links without a destination (Como funciona, Ajuda, Termos, store badges) are omitted.
- **Auth layout (AuthCard).** `<main>` holds the form column first in the DOM. From 1024, the art panel (primary bg, white text: Logo `onPrimary`, a `<p>` headline "Banho e tosa sem complicação", the subtitle and ©) sits on the left via grid order. It has no focusable content and no heading. Under 1024 the Logo sits above the form (`until-lg`).
- **Sign out.** It stays in the header (the design has it only on Conta, which is still a placeholder). The flow is unchanged.

## Consumed API contract
None. No request is added, removed or changed.

## Implementation steps
1. Tokens + breakpoints + light-only removal (and its tests) first. Then the shared components, then the shell, then the pages.

## Expected tests
- `contrast.test.ts` + `test/support/contrast.ts`: light only. Pairs: text/text-muted on every bg (incl. page); primary-fg on canvas/surface/page/selected/subtle (4.5); text-on-primary on primary/hover/pressed (4.5); status fg on its bg and on surface (4.5); text-on-solid on solid; border-strong and focus-ring on the strong surfaces + selected (3); primary on surface (3). Dark and primitive-count assertions removed.
- New `light-only.test.ts`: no `data-theme` or `prefers-color-scheme` in `src/**/*.css`, `tokens.css` has one `:root` colour block, `index.html` has no `theme-init`, and its `color-scheme` meta is `light`.
- `css-guard.test.ts`: drop the dark-selector expectation. `fonts.test.ts`: new `BREAKPOINTS` and the header media block.
- `SiteLayout.test.tsx`: landmarks (banner, 2 navs, main, contentinfo), 5 items per menu, `aria-current`, skip link, sign-out confirm. Remove the Tema tests and the `matchMedia` label tests.
- New `SiteFooter.test.tsx` (links and year), `Logo.test.tsx`. Update `EmptyState.test` (icon is `aria-hidden`), `PasswordField`/`LoginForm` (eye toggle name and `aria-pressed`), `TextField.test` (error description, leading icon hidden), `Page.test` (visually hidden title still is the h1), `HomePage.test` (hero + notice).
- Delete: `App.theme.test.tsx`, `test/app/ui-preferences/*`, `test/html/theme-init-script.test.ts`, `test/data/{datasource/ui-preferences-storage,repository/ui-preferences-repository}.test.ts`, `test/shared/components/ThemeControl/*`, `test/navigation/use-viewport-band.test.ts` (+ `media-query.test.ts` if the util goes). Simplify `test/support/match-media.ts` or delete it if unused.

## Risks
- Visibility rules live only in CSS (jsdom cannot see them). The QA browser pass at the 5 widths and at 200% zoom is the real check.
- There is no git in `web-client/` (D4), so the removed dark code is gone. The dashboard `../web` keeps the same implementation (WEB-018) for the later dark-mode task. List the removed files in the QA report.
- Users keep a stale `petapp.theme` key in localStorage. It is harmless and ignored.

## Assumptions
- UI copy stays as today (h1 "Entrar"/"Criar conta", tab label "Pets"). The design copy ("Que bom te ver", "Meus pets") is not applied.
- Elements without a feature are omitted: bell/chat buttons, "Manter conectado", "Esqueci a senha" (WC-002), Termos/Privacidade, the Home search bar, location, store and appointment cards, the art panel's mock card and rating, and footer links without a route.
- Header search slot (≥ 1024) = a link styled as the search pill, to `/explorar`, named "Buscar pet shop ou serviço". WC-003 turns it into a real search.
- Conta in the header is the account pill with a `user` icon (no initials: the layout does not read `/me`). Under 768 the header has no account button (Conta is in the tab bar).
- Sign out stays in the header (icon-only < 1024, label ≥ 1024) until WC-009 builds the Conta page.
- Home keeps "Início" as a visually hidden h1. The design headline is a `<p>` with display style.
- The tab label is 12 px (the design has 11 px) for legibility. The focus ring is orange (`primary-fg`).
- Header, tab bar and footer stay in `src/navigation/SiteLayout/` (they import `nav-items`/`paths`). Only `Logo` is new in `src/shared/components`.

## Blocking questions
