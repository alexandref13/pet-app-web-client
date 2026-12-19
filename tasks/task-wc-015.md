# WC-015 — OTP code input with one box per digit

**Type:** code (UI) · **Mode:** quick (`--rapido`) · **Risk:** normal · **Backend:** none
**Mobile reference:** `../mobile/src/modules/auth/presentation/components/CodeForm` (behaviour); visual: the standard OTP pattern.

## Product decision (user, 2026-12-19)
The code screen ("Confirmar e-mail") uses a single plain text field and looks poor. Use the **standard OTP input: 6 separate boxes, one digit each**, nicer looking, following the design tokens.

## Scope
1. New shared component `src/shared/components/OtpField/` (6 boxes, numeric) usable with React Hook Form (controlled via `Controller` or `value/onChange`), so WC-002 (reset code) and WC-010 (change e-mail code) reuse it.
2. Behaviour:
   - typing a digit moves focus to the next box; Backspace on an empty box goes back and clears the previous one; ArrowLeft/ArrowRight move; Home/End jump;
   - **paste** of the whole code (with spaces/dashes) fills every box; only digits are accepted;
   - `autoComplete="one-time-code"` and `inputMode="numeric"` so the browser/phone can autofill the SMS/e-mail code (put it on the first box; autofill of the whole value must fill all boxes);
   - when the 6th digit is entered the form may submit automatically **only if** the spec decides it is safe (no double submit — existing `isSubmitting` guard);
   - error state: all boxes with the error border, message below (`aria-describedby`), focus back to the first empty/first box; after `INVALID_VERIFICATION_CODE` the boxes are cleared and focus returns to the first.
3. Accessibility: a `fieldset`/`group` with a visible label "Código de verificação" and each box labelled "Dígito N de 6"; announced errors; visible focus ring per box.
4. Visual: boxes 44–56 px wide, large tabular digits (Inter), radius and borders from tokens, active box with primary focus ring, gap from `--space-*`. On 320 px the 6 boxes fit without horizontal scroll (shrink the box size, never overflow).
5. Replace the `TextField` in `src/modules/auth/presentation/components/CodeForm/CodeForm.tsx`. Validation rule stays `^[0-9]{6}$` (`use-code-form.ts`); `maxLength 12` tolerance becomes paste sanitising.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Confirmar e-mail shows 6 boxes; typing, Backspace, arrows, paste and autofill work (tests for each)
- [ ] Error and resend behaviour unchanged (countdown, Retry-After, attempts hint)
- [ ] Fits at 320 px; keyboard and screen-reader labels correct
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green
