# QA — WC-015 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (100 files, 1111 tests) · build ✅ (JS 438 kB, under the 500 kB ceiling) · browser pending (orchestrator)

## Acceptance criteria
- [x] 6 boxes; typing, Backspace, arrows, Home/End, paste and autofill — covered in `src/test/shared/components/OtpField/OtpField.test.tsx`
- [x] Error and resend unchanged — `VerifyEmailPage.test.tsx` (error clears the boxes and focuses the first; auto-submit lock)
- [x] Fits at 320 px — CSS read (`minmax(0, size)`, `min-inline-size: 0`); real width: browser pending
- [x] Labels: legend "Código de verificação", "Dígito N de 6", `aria-describedby`, `aria-invalid`
- [x] lint, typecheck, test, build green

## Required fixes
None.

## Important
None.

## Suggestions
- 🟢 `OtpField.module.css:.boxes` — at 320 px boxes are ~41 px wide (48 px tall); below the 44 px target in the spec, but the spec also forbids overflow. Accepted; confirm in the browser.
- 🟢 `OtpField.tsx` error `<p>` has no `role="alert"`, same as `TextField`. It is announced through focus plus `aria-describedby`; consider a live region for all fields later.

## Learnings for context
- OtpField value is a string with a space for an empty middle box, so `normalizeCode` + `^[0-9]{6}$` rejects holes — `src/shared/components/OtpField/otp-slots.ts`
- `useCodeForm` returns `codeField` (useController) and `submit(event?)`; no event means auto-submit through the same `isSubmittingRef` lock — `src/modules/auth/controllers/use-code-form.ts`
- Code form uses `reValidateMode: 'onSubmit'` and `clearErrors` on edit — `src/modules/auth/controllers/use-code-form.ts`
