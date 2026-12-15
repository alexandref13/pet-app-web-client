# QA WC-014 — Web-client v1 design (light only) — round 1

**Verdict: APPROVED** (no blocking item; two important items below)

## Validations
- yarn lint OK, yarn typecheck OK, yarn test OK (97 files, 1078 tests), yarn build OK (JS 430 kB < 500 kB budget; no source maps).
- Browser pass at 320/390/768/1024/1440, 200% zoom and text-only enlargement: **pending** (no dev server started, per instructions). Verified by code reading only.

## Acceptance criteria (code/tests)
- Light only: no data-theme / prefers-color-scheme in src CSS, index.html has color-scheme=light and no theme-init, tokens.css has one :root colour block (light-only.test, css-guard, contrast pass). OK
- Shell: skip link first in DOM, header -> main#main-content -> footer / tab bar; both navs in DOM and hidden by CSS (display:none at the right breakpoints); search slot and labels at 1024; aria-current tests pass. OK
- Auth split layout (main owned by AuthCard, h1 own), eye toggle, field errors, Home hero, EmptyState: covered by tests. OK
- Reduced-motion rule kept. OK

## Declared deviations
- `hero` prop on Page: accepted (small, optional, documented).
- Search link inside nav "Menu principal": accepted; a link to Explorar is a valid nav item (green: could sit outside the nav when WC-003 makes it a real search).
- AuthCard without Page (own h1 + useDocumentTitle): accepted (AuthCard owns main).
- Removed "Ainda não tem conta?/Já tem conta?" text: accepted, but it is a copy change outside the spec ("copy stays"); the outline link keeps the destination name. Confirm with the owner.
- "Agora não" as quiet button, weight 800->700, no code-input style, drawn eyeOff icon: accepted.

## Findings
1. Important — `src/navigation/SiteLayout/SiteLayout.module.css` (.layout padding-bottom) and `SiteNav.module.css` (.tabs, .tab min-height): the tab bar is fixed and grows with text (min-height, 12 px label wraps with overflow-wrap), but the reserved space is fixed at `--tabbar-height` (64 px) + safe area. With text-only enlargement to 200% (or long labels wrapping at 320 px) the last content stays behind the bar and cannot be scrolled into view (WCAG 1.4.4 / 1.4.10 and the "not hidden behind it" criterion). Fix: reserve space from the real bar height (e.g. measure with ResizeObserver into a CSS var, or make the tokens rem-based with the bar and padding sharing one value), then confirm in the browser.
2. Important — spec says "copy stays as today": removal of the "Ainda não tem conta?/Já tem conta?" text in LoginPage/RegisterPage needs the owner's OK, or restore it as a visible prefix of the divider/link.

## Suggestions
- Move the search pill out of nav "Menu principal" when it becomes a real search (WC-003).

## Removed files (no git)
Dark theme plumbing: ui-preferences (app, model, repository, datasource), ThemeControl, use-viewport-band, media-query util and their tests, as listed in the spec.

## Docs proposals
- docs/padrao-de-codigo.md: "light only until a dark-mode task; every new CSS uses the tokens from tokens.css; do not add data-theme / prefers-color-scheme".
- docs/definicao-de-pronto.md: for fixed bars, reserved space must follow the real bar height (text enlargement check at 200%).

## Learnings for context
- src/navigation/SiteLayout/SiteNav.module.css — both menus stay in the DOM; breakpoint 768 hides the tab bar, 1024 shows the account label and search.
- src/shared/theme/tokens.css — light only, `--color-primary-fg` (orange text/links), border-strong for form controls, danger-fg #B42318 (design #D92D20 fails contrast).
- src/shared/components/Page/Page.tsx — `titleVisuallyHidden` and `hero` props.
- src/test/shared/theme/light-only.test.ts — guard against re-adding dark theme.

---

# Round 2 (targeted check)

**Verdict: APPROVED** (no blocking item remaining)

## Validations
- yarn lint OK, yarn typecheck OK, yarn test OK (98 files, 1080 tests), yarn build OK (JS 430 kB).
- Browser pass (200% text, 320 px) still pending; verified by code reading.

## Round 1 items
1. Tab bar space: FIXED. `.tabs` is `position: sticky; bottom: 0` and the last child of `.layout` (min-height 100dvh, `.main` flex:1), so the bar takes its real height in the flow. Short page: bar at the screen bottom. Long page: stuck at the bottom, last content reachable. >= 768: `display: none`. Safe area kept as the bar's padding-bottom. No ancestor with overflow other than visible (html/body/#root only set height), so sticky works.
2. "Ainda não tem conta?/Já tem conta?": FIXED via `footerLabel` in AuthCard, LoginPage and RegisterPage, with tests.

## Learnings for context
- src/navigation/SiteLayout/SiteNav.module.css — tab bar is sticky and the last child of .layout; do not add overflow to html/body/#root/.layout (breaks sticky) nor a fixed padding-bottom.
- src/modules/auth/presentation/components/AuthCard/AuthCard.tsx — optional `footerLabel` prop shows the text before the footer link.
