# WC-009 — Account: overview, edit profile (photo, phone, birth date), change password, addresses

## Goal
The signed-in customer manages their account on the site as in the app (MOB-004/007/008/013/025): see their data, edit name/phone/birth date/photo, change the password without being signed out, and keep up to 10 addresses with one default. Mobile-first; side menu from 1024 px (design frame 13 "Conta").

## Acceptance criteria
- [ ] Given a signed-in user on `/conta`, then the page (h1 "Conta") shows avatar (photo or initials), name, e-mail with `StatusBadge` "E-mail verificado" or "E-mail não verificado" + link "Verificar agora" (→ `/confirmar-email` with no state, so no code is resent), Celular (masked), Data de nascimento (dd/mm/aaaa or "Não informada"), default address (one line or "Nenhum endereço"), pet count, and actions Editar perfil, Endereços, Alterar senha, Sair (ConfirmDialog, same copy as the header). No "Alterar e-mail" entry (WC-010).
- [ ] Given a guest on any `/conta*` URL, then `RequireAccount` (WC-016) shows the LoginPrompt with **0 requests**; after signing in they return to that URL.
- [ ] Given `/conta/perfil`, when the form opens, then it is prefilled from `/me` (mounted only after `/me` resolves); when the user saves only name/phone/date, then `PUT /me` carries `name`, `phone`, `birth_date` (`null` when blank) and **no** `photo_image_id` key; then `/me` cache is replaced with the response and the user lands on `/conta` with the notice "Perfil atualizado.".
- [ ] Given a new photo, when saving, then `POST /images` runs first and its `id` goes as `photo_image_id`; "Remover foto" sends `photo_image_id: null`; a `PUT /me` server failure after upload deletes the uploaded image (`saveWithPhoto`).
- [ ] Given `IMAGE_REJECTED` (422), then the photo field shows "Esta imagem não pode ser usada. Escolha outra foto." and the draft returns to `keep`; given `IMAGE_MODERATION_UNAVAILABLE` (503), then the photo field shows the "tente de novo" message and **keeps** the draft; other upload errors (413/415/`INVALID_IMAGE`/429/507) show the server message in the photo field; invalid type/size is caught before upload (`image-file.ts`).
- [ ] Given a `PUT /me` 422, then `name`/`phone`/`birth_date` errors land on their fields (focus on the first, `aria-describedby`), `photo_image_id` on the photo field, anything else in `FormAlert`; 404 `IMAGE_NOT_FOUND`/409 `IMAGE_ALREADY_IN_USE` → photo field; 503/429/network → `FormAlert` with the retry time.
- [ ] Given `/conta/senha` (current, new, confirm; hidden username = e-mail), when the change succeeds, then the returned tokens start a new session (no sign-out, no splash, same tab keeps working, other tabs keep their session via the rotated token), the user lands on `/conta` with "Senha alterada.", and passwords/tokens are not in the mutation cache, URL, history state or storage other than the refresh token.
- [ ] Given wrong current password (422 `current_password` "Senha atual incorreta."), confirmation mismatch, 429 (5 wrong in 15 min, `Retry-After`) or 503, then the message goes to the field or `FormAlert` and the form stays usable.
- [ ] Given `/conta/enderecos`, then the list (default first, badge "Padrão") shows label, formatted address and actions Editar, Tornar padrão (not on the default), Excluir (ConfirmDialog "Excluir endereço?"); empty → `EmptyState` with "Cadastrar endereço"; load error → `ErrorState` with retry; with 10 addresses "Novo endereço" is replaced by the note "Você pode cadastrar até 10 endereços.".
- [ ] Given `/conta/enderecos/novo`, then fields Apelido (opcional), CEP (mask `00000-000`), Rua, Número, Complemento (opcional), Bairro, Cidade, Estado (UF select) validate as the backend; checkbox "Usar como endereço padrão" appears only when the user already has an address; success → list with "Endereço cadastrado."; 409 `ADDRESS_LIMIT_REACHED` → `FormAlert` with the server message.
- [ ] Given `/conta/enderecos/:addressId`, then the form is prefilled from the addresses list (no GET by id exists); an id not in a fresh list, or `ADDRESS_NOT_FOUND` on save/default/delete, → back to the list with "Endereço não encontrado." and the list refetched.
- [ ] Given any address mutation, then the list always refetches and `/me` refetches only when the default may have changed (MOB-025 rule; see Solution design); after deleting, focus goes to the list h1.
- [ ] Given sign-in (or a session restored on boot), then `errorReporter.setUser(me.id)` is called once with only the UUID; on sign-out/session end it is called with `null`; guests never call it.
- [ ] Responsive/a11y: base CSS for 320–390 px, `@media` 768/1024 only; at 320 px no horizontal scroll, inputs/buttons ≥ 44 px tall < 768; ≥ 1024 the account side menu (`nav` "Conta", `aria-current="page"`) is visible on every `/conta*` page and the phone action list is hidden; one h1 per page; keyboard-only flow works; save results announced (`FormAlert`/notice with `role="status"`); 200% zoom reflows.
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green; main bundle under the 500 kB ceiling.

## Scope
**In:** `/conta`, `/conta/perfil`, `/conta/senha`, `/conta/enderecos`, `/conta/enderecos/novo`, `/conta/enderecos/:addressId`; account layout; `setUser`; moves of shared validators/fields; tests.
**Out:** change e-mail (WC-010), notifications/appearance/help/CPF from the design frame, ZIP → address lookup service (see A2), dark mode, account requirements checklist (booking task).

## Context used
- `ctx-convencoes`: 422 whitelist, catch order, `setQueryData` → `restartInFlight`, secrets `gcTime: 0` + `reset()`, 2nd use → `src/shared`, focus with `flushSync`, `@media` literals.
- `ctx-dominio`: phone/name/password/birth-date rules; Sentry only the UUID. `ctx-feature-auth-session`: `/me` owner/reader, setUser pending. `ctx-feature-layout-theme`: `Page`, tab bar, side column pending.
- Mobile `ctx-feature-account` (MOB-004/008/013/025): `PUT /me` single call site, photo omit/null, address × `/me` rule, change password = new session. Copy: `../mobile/src/modules/account/controllers/use-*.ts`.
- Dashboard `../web/src/modules/store-profile/presentation/components/{ZipCodeField,AddressFieldset}`. WC-016 (`RequireAccount`), WC-008 (photo error helper), WC-002 (`PasswordField`).

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/navigation/paths.ts` | `accountProfile`, `accountPassword`, `accountAddresses`, `accountAddressNew`, `accountAddressEdit` (`/conta/enderecos/:addressId`) + builder `toAccountAddressEdit(id)` |
| edit | `src/navigation/RootRouter.tsx` (WC-016 tree), `return-path.ts` | `/conta` parent with `AccountLayout` + child routes inside `RequireAccount`, lazy (`account-pages.ts` reexport, `RouteErrorBoundary` + `Suspense`); add the `/conta/*` patterns to `RETURNABLE_PATTERNS` |
| create | `src/app/use-report-signed-in-user.ts` | `useMeQuery({ isReader: true, enabled: isAuthenticated })` → effect `setUser(id)` / cleanup `setUser(null)`; called from `RootRouter` |
| move | `src/modules/auth/service/auth-validation.ts` → `src/shared/validation/person-validation.ts` | `validateName`, `validateBirthDate`, password validators (auth keeps re-exports) |
| move | `src/modules/auth/presentation/components/PasswordField/` → `src/shared/components/PasswordField/` | used by auth (WC-001/002) and account |
| create | `src/shared/components/ZipCodeField/` | copy of the dashboard field (uses `shared/utils/zip-code.ts`) |
| create | `src/shared/validation/address-validation.ts` | port of `../mobile/src/shared/validation/address-validation.ts` (+ `label` ≤ 40) |
| create | `src/shared/helpers/sign-out-copy.ts` | sign-out title/description moved from `layout-texts.ts` (header + account) |
| reuse/create | `src/shared/helpers/photo-upload-error.ts` | the helper WC-008 creates for photo-field messages; create here only if WC-008 did not |
| create | `src/modules/account/data/{dtos,models,datasource,repository,queries}/` | `profile-datasource.ts` (**only `PUT /me` call site**; DTO type with required `phone`), `password-datasource.ts`, `addresses-{datasource,repository}.ts`, `addresses-keys.ts`, `use-addresses-query.ts`, `use-update-profile-mutation.ts`, `use-change-password-mutation.ts`, `use-address-mutations.ts`, `invalidate-addresses.ts` |
| create | `src/modules/account/service/` | `profile-form-mapper.ts`, `address-form-mapper.ts`, `account-formatters.ts` (phone, date, address line, pet count, initials), `account-texts.ts` (notices, labels) |
| create | `src/modules/account/controllers/` | `use-account.ts`, `use-edit-profile-form.ts`, `use-change-password-form.ts`, `use-addresses.ts`, `use-address-form.ts` |
| create | `src/modules/account/presentation/` | `AccountLayout` (aside ≥ 1024), `AccountMenu`, `AddressCard`, `AddressForm`; pages `AccountPage`, `EditProfilePage`, `ChangePasswordPage`, `AddressesPage`, `AddressFormPage` (+ `.module.css`) |
| edit | `src/navigation/SiteLayout/SiteHeader.tsx`, `layout-texts.ts` | import sign-out copy from shared |

## Solution design
- **Layout:** `AccountLayout` = `<Outlet/>` < 1024; ≥ 1024 two columns (aside 280 px: profile card with avatar, name, "Cliente desde <mês ano>" from `createdAt`, then `AccountMenu`: Resumo, Editar perfil, Endereços, Alterar senha, Sair). `AccountPage` < 1024 shows the profile card + data list + action list + full-width "Sair"; ≥ 1024 hides its action list (menu already has it). Sub-pages show a "Voltar para Conta" link only < 1024. Forms single column; ≥ 768 address short fields in a 2-column grid (CEP | Número, Cidade | Estado).
- **`/me`:** account pages are owners (`useMeQuery()`); `AccountLayout` aside is a reader. Profile save writes the response with `setQueryData(meKeys.detail())` → `restartInFlight`; invalidate only on error.
- **Profile form:** `PhotoField` (`previewAlt` "Sua foto"), Nome, Celular (`PhoneField`, hint "A loja usa esse número para falar com você sobre agendamentos."), Data de nascimento (`type="date"`, A6). Mapper always writes `name` (trimmed), `phone` (digits), `birth_date` (`null` if blank); `photo_image_id` only via `saveWithPhoto` (keep → omitted). `useRef` anti double submit; fields disabled while saving.
- **Change password:** repository calls `PUT /me/password`, maps tokens with `toSessionTokens` and calls `sessionRepository.startSession(tokens)` itself, returning `void` (tokens never reach mutation data). Mutation `gcTime: 0`; controller `reset()` in `finally`. Inputs `autoComplete` `current-password` / `new-password`. 422 whitelist `currentPassword`, `newPassword`, `newPasswordConfirmation`.
- **Addresses:** list query key `['account','addresses','list']`, `FRESHNESS.identity`. Refetch rule (MOB-025): create/update → `/me` too when `error !== null || saved.isDefault !== false`; set default → always; delete → when error or `wasDefault !== false` (read from cache in `onMutate`; missing = default). Invalidation in `onSettled` with `void`. "Tornar padrão"/"Excluir" disable that card's buttons while pending; result announced (`role="status"`: "Endereço padrão alterado." / "Endereço excluído."). 422 whitelist: `label`, `zipCode`, `street`, `number`, `complement`, `neighborhood`, `city`, `state`. Mapper: CEP digits only, blank label/complement → `null`, `is_default` only on create.
- **Edit address prefill:** from `useAddressesQuery` data (`find` by id); while pending → `Loading`; id absent after a successful fetch → navigate to list with notice. Form mounts only when prefilled (`key` = id).
- **Notices:** navigation state `notice` read once with `readNotice` (`shared/utils/location-state.ts`), shown as `FormAlert` info, then cleared with `replace`.
- **Errors:** codes only via `shared/helpers/*`; general message `getErrorMessageWithRetry`.

## Consumed API contract
| Method · route | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `GET /me` | bearer | — | 200 `MeDto` | 401 |
| `PUT /me` | bearer | `{ name, phone, birth_date: str\|null, photo_image_id?: uuid\|null }` (`phone` always) | 200 `MeDto` | 400, 404 `IMAGE_NOT_FOUND`, 409 `IMAGE_ALREADY_IN_USE`, 422 `name/phone/birth_date/photo_image_id`, 503 `Retry-After: 1` |
| `POST /images` | bearer | multipart `file` (JPEG/PNG/WebP ≤ 10 MB) | 201 `{ id, url, … }` | 413, 415, 422 `VALIDATION_ERROR/INVALID_IMAGE/IMAGE_REJECTED`, 429, 503 `IMAGE_MODERATION_UNAVAILABLE/SERVICE_UNAVAILABLE`, 507 |
| `DELETE /images/{id}` | bearer | — (orphan cleanup only) | 204 | 404 |
| `PUT /me/password` | bearer | `{ current_password, new_password, new_password_confirmation }` (never trimmed) | 200 tokens (same as login); old refresh tokens revoked | 422 `current_password/new_password/new_password_confirmation`, 429 `Retry-After`, 503 |
| `GET /me/addresses` | bearer | — | 200 `Address[]` (default first) | 401 |
| `POST /me/addresses` | bearer | `{ label, zip_code, street, number, complement, neighborhood, city, state, is_default? }` | 201 `Address` | 409 `ADDRESS_LIMIT_REACHED`, 422 fields |
| `PUT /me/addresses/{id}` | bearer | same without `is_default` (ignored) | 200 `Address` | 404 `ADDRESS_NOT_FOUND`, 422 |
| `PUT /me/addresses/{id}/default` | bearer | — | 204 | 404 `ADDRESS_NOT_FOUND` |
| `DELETE /me/addresses/{id}` | bearer | — | 204 (oldest remaining becomes default) | 404 `ADDRESS_NOT_FOUND` |

Source: `../backend/docs/api/users.md`, `addresses.md`, `images.md`.

## Implementation steps
1. Moves to `src/shared` (validators, `PasswordField`, sign-out copy) + `ZipCodeField`, `address-validation`; auth suites stay green.
2. Account data layer (datasources, repositories, queries) with tests, then `use-report-signed-in-user`.
3. Controllers, pages, `AccountLayout`, routes/paths/returnable patterns.

## Expected tests (`src/test/`, mirroring `src/`)
- `profile-datasource`: body always has `phone`; keep → no `photo_image_id` key; remove → `null`. `profile-form-mapper`: trim, blank date → `null`.
- `use-edit-profile-form`: prefill; success writes `/me` cache + notice; 422 per field + focus; `IMAGE_REJECTED` resets draft; 503 moderation keeps draft; `IMAGE_NOT_FOUND` on photo field; orphan delete after `PUT` 500.
- `use-change-password-form`/repository: `startSession` called with returned tokens, no `clearSession`; 422 current password on field; 429 message with time; mutation cache has no secrets after success and error (WC-002 helper if present).
- `use-address-mutations`: `/me` invalidated only per rule (create non-default → list only; set default → both; delete non-default from cache → list only; delete unknown → both; error → both).
- `use-address-form`/`use-addresses`: checkbox only with existing addresses; 409 limit; `ADDRESS_NOT_FOUND` → list + notice; unknown id → list; delete → focus h1.
- `use-report-signed-in-user`: authenticated → `setUser(id)` once; sign-out → `null`; guest → never (fake reporter `support/error-reporter.ts`).
- Pages: `AccountPage` unverified e-mail link has no state, no "Alterar e-mail"; `AddressesPage` empty/error/limit states; `AddressFormPage` labels and `aria-describedby`.
- Narrow viewport: CSS-module assertion that `AccountLayout` aside and two-column grid live only in the 1024 `@media` block and the phone action list is hidden there; `css-guard` green.
- `RootRouter.integration`: guest `/conta/enderecos` → prompt → sign in → back to it; signed-in edit profile → `/conta` with notice.

## Risks
- `PUT /me` without `phone` = 422 on every save: single call site + required DTO type + test.
- Another tab refreshing with the old token during the change may end as `expired` (storage keeps the new token; reload restores). Check with two tabs.
- Moving `PasswordField`/validators touches WC-001/002 files: run auth suites. Layout/dialogs: check 320/390/768/1024/1440 in the browser.

## Assumptions
- A1: Addresses data stays in `modules/account` (only consumer in v1); moves to `src/data` when booking/checkout needs it.
- A2: "ZIP lookup like the dashboard" = the dashboard's CEP mask/normalize field + UF select; the dashboard (and mobile) have no ZIP → address service, so none is added.
- A3: Success of profile/password/address forms navigates back with a notice (web equivalent of the mobile `goBack()` + announcement).
- A4: E-mail is shown read-only; the design's "fale com o suporte" hint is omitted (WC-010 will add the flow).
- A5: `setUser` lives at the router level (reader of `/me`), mirroring the dashboard's `use-merchant-gate.ts`; signing in therefore fetches `/me` once even off Início.
- A6: Birth date `max` and validation exactly as the register form (`use-register-form.ts`: `max = today()`, `validateBirthDate` rejects today).

## Blocking questions
