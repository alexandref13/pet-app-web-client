# QA — WC-011 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (219 files, 2606 tests) · build ✅ (main JS 476.49 kB, under the 500 kB cap) · browser pending (the orchestrator checks 320/390/768/1024/1440)

## Acceptance criteria
- [x] Sign-up with and without address (tests) — `use-register-form.test.tsx` covers off → `address: null`, on → payload (ZIP digits only, trimmed text, blank complement = null), and the empty-and-on case (errors, focus on ZIP, no request). `RootRouter.integration.test.tsx` covers 202 → automatic login → Confirmar e-mail with the snake_case body.
- [x] Fields fit at 320 — the fieldset has `min-inline-size: 0` and no border or padding; the grid is `minmax(0, 1fr)` on phones and two columns from 768. Only verified by reading the CSS and by CSS-text tests (jsdom has no layout), so browser pending.
- [x] lint, typecheck, test, build green.
- [x] Payload against `../backend/docs/api/users.md`: `address.*` in snake_case, `complement` null when blank, `address: null` when off (`auth-api-repository.ts:34-41`). 422 `address.*` maps to the fields through `SERVER_FIELDS`, and a bare `address` error becomes the general alert (tested).
- [x] Account › Endereços after the refactor: `AddressFields` keeps the same field order, labels and `autoComplete`, and has a `leadingField` slot for Apelido. The suites for the account pages and `use-address-form` are green. `CheckboxField` replaces the inline checkbox, and `AccountLayout.css.test.ts` was updated to the new CSS files.
- [x] GuestOnly: Suspense and error boundary were added. `Entrar` and the other guest pages are eager, so the fallback only appears for Criar conta. The fallback has one `main`, and the loaded page brings its own `main` and `h1` through AuthCard.
- [x] A11y: the legend "Endereço" is `visually-hidden`; the checkbox is a `label` with `min-height: var(--touch-target)` and a hint tied by `aria-describedby`. The DOM order is checkbox → fieldset → CEP, so focus order matches (there is a test for it). Required fields have `aria-required`.

## Required fixes
None.

## Important
- 🟡 `src/navigation/GuestOnly.tsx:21` — when the lazy chunk fails, `RouteErrorBoundary` renders an `h1` and an `alert`, but outside any `<main>`, because the guest pages have no SiteLayout. The error screen has no main landmark. → Wrap the boundary's fallback or the boundary itself in a `<main>` here (for example an `onError`/wrapper `main` with the same `styles.loading` class), and extend the "chunk que falha" test in `src/test/navigation/GuestOnly.test.tsx` to assert `getByRole('main')` and the hidden `h1`. The test today only checks the alert.
- 🟡 `netlify.toml` (untracked) — a deploy file unrelated to WC-011 is in the working tree. → Keep it out of this task's commit (commit only the WC-011 paths).

## Suggestions
- 🟢 `src/shared/components/AddressFields/` has no component test of its own (covered only through the sign-up and account forms). A small test of the leading slot and field order would protect the shared piece.
- 🟢 The narrow-viewport assertion is a CSS-text test (`RegisterForm.css.test.ts`), the project's pattern since jsdom has no layout. The real 320 px check depends on the browser pass.
- 🟢 While the lazy chunk loads there is a `main` with "Carregando" but no `h1`. That is brief and acceptable, but a visually hidden `h1` would keep the heading structure on slow networks.

## Learnings for context
- Criar conta is a lazy chunk (`register-pages.ts`) because the shared address fields added 5.6 kB to the main bundle. `GuestOnly` is now the boundary and Suspense for guest routes (main 476.5 kB). — `src/navigation/GuestOnly.tsx`, `src/modules/auth/register-pages.ts`
- RHF keeps validating registered fields after they unmount (`shouldUnregister` off), so optional groups need `validateWhenHasAddress` and `clearErrors('address')` on toggle off. The typed values stay, so turning it back on restores them. — `src/modules/auth/controllers/use-register-form.ts`, `src/modules/auth/service/auth-validation.ts`
- The 7 address fields, their validators and `toAddress` are shared by the sign-up and Conta › Endereços: `AddressFields` (with `leadingField`), `CheckboxField`, `ADDRESS_FIELD_VALIDATORS`, `address-fields.ts`. — `src/shared/components/AddressFields/AddressFields.tsx`, `src/shared/utils/address-fields.ts`
- Tests that open `/criar-conta` through `RootRouter` must use `await screen.findByLabelText(...)`, because the page is lazy. — `src/test/navigation/RootRouter.integration.test.tsx`
