# QA — WC-009 (round 1)

**VERDICT:** REJECTED

**Checks:** lint ✅ · types ✅ · tests ✅ (141 files / 1621 tests) · build ✅ (main JS 453.7 kB < 500 kB; `account-pages` lazy chunk 27 kB) · browser pending (orchestrator: 320/390/768/1024/1440, two tabs during password change, keyboard flow, 200% zoom)

## Acceptance criteria
- [x] `/conta` overview (avatar/initials, name, e-mail + badge, "Verificar agora" without state, phone, birth date, default address, pets, actions, Sair with header copy, no "Alterar e-mail") — `AccountPage.tsx`, `AccountPage.test.tsx`.
- [x] Guest on `/conta*` → LoginPrompt, 0 requests, back after sign-in — `RootRouter.tsx` (children inside `RequireAccount`), `RootRouter.integration.test.tsx`; `/conta/*` in `RETURNABLE_PATTERNS`.
- [x] Profile prefill after `/me`; `PUT /me` always `name`/`phone`/`birth_date` (null when blank), no `photo_image_id` key on keep; cache replaced via `setQueryData` + `restartInFlight`; notice "Perfil atualizado." — single call site `profile-datasource.ts` (grep: only `'/me'` PUT), required `phone` in the DTO type, `profile-repository.test.ts`, `account-queries.test.tsx`.
- [x] New photo → upload first, id as `photo_image_id`; remove → `null`; orphan delete after `PUT` 500 — `saveWithPhoto`, `use-edit-profile-form.test.tsx`.
- [x] Photo errors: `IMAGE_REJECTED` resets the draft, moderation 503 keeps it, 429/507 of the upload on the photo field (upload-marked errors only), client-side type/size check — code + tests.
- [x] `PUT /me` 422 per field + focus, `photo_image_id` → photo field, 404/409 image → photo field, 503/429/network → `FormAlert` — code + tests.
- [x] Change password: repository calls `startSession` with the returned tokens and returns `void`; `gcTime: 0` + `reset()` in `finally`; only the notice goes into history state; status stays `authenticated` (no splash) — `password-repository.ts`, `use-change-password-form.test.tsx`. Two-tab check: browser pending.
- [x] Wrong current password / mismatch / 429 / 503 → field or `FormAlert`, form usable — tests.
- [x] Addresses list (default first, badge, actions, ConfirmDialog, empty, error, limit note at 10) — `AddressesPage.test.tsx`.
- [x] New address fields, mask, UF select, default checkbox only with existing addresses, 409 limit → `FormAlert` — `AddressFormPage.test.tsx`.
- [ ] Edit address: an id missing from the list → list + "Endereço não encontrado." **and the list refetched** — fails when the cached list is still inside `staleTime` (see fix 1). `ADDRESS_NOT_FOUND` on save/default/delete works.
- [x] `/me` refetch rule (MOB-025) on create/update/default/delete/error; focus to h1 after delete/default — `use-address-mutations.ts`, `account-queries.test.tsx`, `AddressesPage.test.tsx`.
- [x] `setUser(id)` once with the UUID only, `null` on sign-out, never for guests — `use-report-signed-in-user.ts` + test.
- [x] Responsive/a11y by code: base CSS mobile, `@media` 768/1024 only; aside and the 2-column layout only at 1024, phone action list hidden at 1024 (CSS test); one h1 per page; `role="status"` notices; focus to `<main>` after sign-out. Pixel checks at 320/1024 and zoom: browser pending.
- [x] lint/typecheck/test/build green; main bundle under 500 kB.

## Required fixes
1. 🔴 `src/modules/account/controllers/use-address-form.ts:45` — `isNotFound` fires on the first render when the cached list is still fresh (`FRESHNESS.identity` = 5 min, no refetch on mount): an id created in another tab (or a URL opened from another tab) is reported as "Endereço não encontrado." and the list is never refetched (`AddressFormPage.tsx:44-47` only navigates; `AddressesPage` reuses the same fresh cache, so the new address stays hidden). The criterion requires "not in a fresh list" and "the list refetched". → When the id is missing from data that was not fetched after this page mounted, refetch once and decide after it settles (e.g. `useAddressesQuery({ refetchOnMount: 'always' })` for the edit page, or `refetch()` when missing and `dataUpdatedAt` < mount time); on not-found, `invalidateQueries(addressesKeys.list())` before navigating. Add a test: fresh cache without the id + server list with it → form prefilled; server list without it → notice and list refetched.

## Important
- 🟡 none.

## Suggestions
- 🟢 `src/shared/helpers/is-rejected-image-error.ts:2` — first `src/shared` → `src/data/repository` import (WeakSet marker in `images-repository.ts`). Acceptable (same instance, type unchanged), but a marker in `src/data/datasource` (next to `ApiError`) would keep `shared` depending only on the datasource layer, as before.
- 🟢 `src/modules/account/controllers/use-addresses.ts:74` — while one card's action is pending, "Excluir" on another card opens the dialog and "Excluir" in it does nothing (silent `begin()` false). Disable the other cards' destructive buttons while `pendingId !== null`, or keep the dialog closed.
- 🟢 `src/modules/account/presentation/components/AddressForm/AddressForm.tsx:38` — at ≥ 768 CEP sits alone in its row (Rua is wide right after it). Keeping DOM order over the spec's CEP | Número pairing is the right call for reading order; consider moving Número next to CEP only if design insists.

Deviations judged OK: shared `Avatar`/initials/photo-draft texts; `buildAccountAddressEditPath` (encodes the id); ZIP without `maxLength` (mask caps 8 digits, paste with punctuation works); upload error marking + `isPhotoUploadLimitError` (PUT /me 429 stays in `FormAlert`); notices via `useRouteNotice`; single sign-out dialog in `AccountLayout` with focus to `<main>`; extra repositories (no secret leaves `password-repository`).

## Learnings for context
- Address edit page decides "not found" from the cached list; with `FRESHNESS.identity` the cache can be 5 min old, so absence in cache is not absence on the server — `src/modules/account/controllers/use-address-form.ts`
- Upload failures are marked by instance (WeakSet) so controllers can tell `POST /images` 429/507 from `PUT` 429 — `src/data/repository/images-repository.ts`
- Password change keeps status `authenticated` (`startSession` → `setSession`), so no splash/guard flicker; tokens never reach React Query — `src/modules/account/data/repository/password-repository.ts`
- `useReportSignedInUser` is the `/me` reader at router level: signing in fetches `/me` once even off pages that own it — `src/app/use-report-signed-in-user.ts`

---

# QA — WC-009 (round 2, targeted)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (`yarn test`: 1625 passed) · build ✅ (main JS 453.7 kB < 500 kB; `account-pages` 27.5 kB)

## Round-1 items
1. 🔴 Address not-found with fresh cache — **fixed**. `src/modules/account/controllers/use-address-form.ts:45-61`: "not found" is decided only by a successful fetch after mount (`isFetchedAfterMount && !isError`); an id missing from a cache that was not fetched since the page opened triggers one `refetch()` (guarded by `hasRefetchedRef`, so no loop); while fetching, `isMissing` is false and the page shows the loader. Failed refetch → `isLoadError` (`:70`) → `ErrorState` with "Tentar novamente" (`retry` → `refetch()`), and a successful retry decides normally. Real not-found → `AddressFormPage.tsx:45-49` calls `invalidateList()` (`invalidateQueries(..., refetchType: 'none')`) then navigates; the list page refetches the stale query on mount. Tests: `AddressFormPage.test.tsx:180-231` (fresh cache + server has id → prefilled, 1 call; server without → notice + `isInvalidated`, 1 call; refetch fails → retry, 1 call before click; in-flight fetch → waits).
- 🟡 (orchestrator) Account forms indented at 1280 — **fixed**. `form.module.css`: no `margin-inline: auto`; `max-width: var(--pet-form-max-width)` only at 768, aligned to the column start like the h1. Covered by `AccountLayout.css.test.ts:50-53`.
- 🟢 Other cards' actions while one is pending — **fixed**. `AddressCard.tsx:50,60` disable "Tornar padrão" and "Excluir" with `isBusy` (`AddressesPage.tsx:57` → `pendingId !== null`); `use-addresses.ts:68` keeps the dialog closed while busy. Test `AddressesPage.test.tsx:117-135`.

## Regressions in the new diff
- None found in the touched files.

## Learnings for context
- Edit pages fed by a list cache decide "not found" only after a successful fetch since mount (`isFetchedAfterMount && !isError`) plus a one-shot refetch ref; on not-found, `invalidateQueries({ refetchType: 'none' })` before leaving so the destination refetches on mount — `src/modules/account/controllers/use-address-form.ts`
- `isFetchedAfterMount` is also true after a failed fetch; combine with `!isError` — `src/modules/account/controllers/use-address-form.ts:44`
