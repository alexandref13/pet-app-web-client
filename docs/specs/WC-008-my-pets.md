# WC-008 — My pets: list, detail, create / edit / delete with photo

## Goal
A signed-in customer manages their pets on the site with the same rules as the mobile app (MOB-005/007/008/026/032): a card grid "Meus pets", a pet detail, a create/edit form with an optional photo, and delete with confirmation. Guests keep seeing WC-016's LoginPrompt. Mobile-first, light theme only (design v1, frame "11 Meus pets").

## Acceptance criteria
- [ ] Given a signed-in user on `/pets`, when the list loads, then `h1` "Meus pets" shows one card per pet (photo or initials, name, "Raça · Macho/Fêmea", size badge, "Vacinado" badge only when `isVaccinated === true`), in API order, each card one link to `/pets/:id` whose accessible name is "Nome, raça, porte x, macho/fêmea"; the header action is a link "Cadastrar pet" (visible label "Novo" < 768, accessible name always "Cadastrar pet").
- [ ] Given the grid, then it has 1 column below 768 px, 2 from 768, 3 from 1200; ≥ 1200 a dashed "Cadastrar outro pet" card closes the grid (link to `/pets/novo`, hidden below 1200 where the header action exists).
- [ ] Given no pets, then `EmptyState` "Nenhum pet cadastrado" / "Cadastre seu primeiro pet para agendar serviços e compras." with link "Cadastrar pet"; given loading → `Loading` "Carregando pets"; given an error → `ErrorState` with the API message and "Tentar novamente".
- [ ] Given `/pets/:id`, then `h1` = pet name, photo (or initials) and rows Porte, Sexo, Castrado, Raça, Vacinado ("Sim/Não/Não informado"), "Alergias ou cuidados especiais" ("Nenhum informado" when null); actions "Editar" (link to `/pets/:id/editar`) and "Excluir pet" (danger). Coming from a fresh list (< 5 min, not invalidated) it renders with **no GET** and no loader.
- [ ] Given `/pets/:id` for a deleted/foreign/invalid id (404 `PET_NOT_FOUND`, or 400 `MALFORMED_REQUEST`), or a list seed answered by 404, then "Pet não encontrado." with a link "Voltar para a lista"; list and `/me` are invalidated once.
- [ ] Given "Excluir pet", then `ConfirmDialog` "Excluir {nome}?" / "Esta ação não pode ser desfeita." (Cancelar focused; Esc cancels, focus back on the button); confirm → 204 → list (replace) with the notice "Pet excluído." announced; 404 → same as success with notice "Pet não encontrado."; `409 PET_HAS_APPOINTMENTS` or any other error → dialog closes, `FormAlert` error with the API message on the detail page, focus back on "Excluir pet", pet unchanged.
- [ ] Given `/pets/novo`, then the form shows Foto (optional), Nome, Raça, Porte (Pequeno/Médio/Grande), Sexo (Macho/Fêmea), Vacinado and Castrado (Sim/Não/Não informado, both starting "Não informado"), "Alergias ou cuidados especiais (opcional)" with the hint "N/500"; Salvar and Cancelar (back to list).
- [ ] Given invalid input (name/breed empty after trim or > 60, no size/sex, care notes > 500), when Salvar, then no request runs, each field shows the backend message (`pets.md` › Validation messages) linked by `aria-describedby`, and focus goes to the first invalid field; a 422 from the server maps to the same fields.
- [ ] Given a valid create, then `POST /me/pets` sends the 7 keys (empty optional = `null`), the detail cache is set, the list and `/me` are invalidated, and the user lands on `/pets` (replace) with "Pet cadastrado." announced.
- [ ] Given `/pets/:id/editar`, then the form is prefilled once per pet id (a background refetch never resets typed values); Salvar → `PUT` with the 7 keys → detail (replace) with "Pet atualizado."; 404 → list with "Pet não encontrado.".
- [ ] Given a photo chosen in the form, then nothing uploads until Salvar; on save `POST /images` then POST/PUT with `photo_image_id`; "Remover foto" on a saved photo sends `photo_image_id: null`; untouched photo omits the key. File checks before upload (type/size) show the error on the photo field.
- [ ] Given the upload fails with `IMAGE_REJECTED` (or 413/415/422 `file`), then the photo field shows the fixed message, the draft returns to the saved photo and focus goes to the photo button; given `503 IMAGE_MODERATION_UNAVAILABLE`, then "Não conseguimos verificar a imagem agora. Tente de novo em instantes." on the photo field, the chosen file is **kept** and Salvar re-uploads it; given `PET_NOT_FOUND` after a successful upload, then the uploaded image is deleted (`DELETE /images/{id}`) and the user goes to the list.
- [ ] Given 320 px width, then list, detail and form have no horizontal scroll; segmented options wrap to new lines; every interactive target is ≥ 44×44 px below 768; the sticky tab bar never covers Salvar; 200% zoom reflows (1.4.10).
- [ ] Keyboard/screen reader: one `h1` per page; segmented fields are native radio groups (`fieldset` + `legend`, arrows move, Tab enters the checked option); visible focus; Salvar `aria-busy` while saving and double submit blocked; save/delete results announced (`role="status"` notice or `FormAlert`).
- [ ] Given a guest on `/pets`, `/pets/:id`, `/pets/:id/editar`, then WC-016's LoginPrompt (reason `pets`); on `/pets/novo` reason `petForm`; 0 requests. After sign-in the user returns to that URL.
- [ ] `yarn lint`, `yarn typecheck`, `yarn test`, `yarn build` green; initial JS stays under the 500 kB ceiling (pages lazy).

## Scope
**In:** `modules/pets` (data → presentation), 3 routes + `paths` builders, `SegmentedField`, `FRESHNESS.profile`, `PET_*` error codes, returnable patterns, tests.
**Out:** PetPicker for booking (WC-005), age/vaccine due/last bath shown in the design (not in the contract), dark theme, `useAccountGate` consumers outside pets, changes to `docs/`.

## Context used
- `ctx-convencoes`: RHF form + `useRef` double-submit guard, `catch` order, photo errors (`is-rejected-image-error.ts`), `FRESHNESS`, `listSeed`/`isSeedOnly`, `restartInFlight`, `ConfirmDialog` focus, lazy pages, CSS guards.
- `ctx-dominio`: errors shape, photos ≤ 10 MB JPEG/PNG/WebP, edge widths.
- `ctx-feature-layout-theme`: `Page` (`actions` slot), `EmptyState` (already styled after frame 11), breakpoints, sticky tab bar + safe area, icons only in `Icon/icons.tsx`.
- Mobile `ctx-feature-pets` (MOB-005/026/032) and `../mobile/src/modules/pets/{service/pet-labels.ts,service/pet-validation.ts,controllers/use-pet-form.ts,controllers/use-delete-pet.ts,data/queries/pets-list-cache.ts,data/queries/remove-detail-when-unobserved.ts}`: copy, rules, cache policy.
- Dashboard code reference: `../web/src/modules/products` (create/edit pages + shared form, `use-product-form.ts` photo branches) and `lazyPage` in `../web/src/navigation/PrivateRoutes.tsx:17`.
- WC-016 spec: `RequireAccount` (`title`, `reason`, `children`), `LoginPrompt`, `return-path.ts` › `RETURNABLE_PATTERNS`, single tree in `RootRouter`.

## Files
| Action | Path | What |
|---|---|---|
| create | `src/modules/pets/data/{dtos/pet-dto.ts,models/pet.ts}` | `PetDto`, `Pet`, `PetSex`, `PetInput` (`PetSize` from `@/data/models/pet-size`) |
| create | `src/modules/pets/data/datasource/pets-datasource.ts` | list/get/create/update/remove on `/me/pets` (ids `encodeURIComponent`) |
| create | `src/modules/pets/data/repository/pets-repository.ts` | `toPet` (fails closed `INVALID_RESPONSE` on unknown size/sex), `toPetRequestDto` (7 keys + `photo_image_id` only if defined), list → `{ items }` |
| create | `src/modules/pets/data/queries/{pets-keys,use-pets-query,use-pet-query,use-create-pet-mutation,use-update-pet-mutation,use-delete-pet-mutation,pets-list-cache,remove-detail-when-unobserved}.ts` | cache rules below |
| create | `src/modules/pets/service/{pet-validation,pet-form-mapper,pet-labels,pet-navigation}.ts` | rules/messages, tri-state ↔ bool, views + options, notices |
| create | `src/modules/pets/controllers/{use-pets,use-pet-detail,use-pet-form,use-delete-pet}.ts` | page state/actions |
| create | `src/modules/pets/presentation/pages/{PetListPage,PetDetailPage,PetCreatePage,PetEditPage}/` | pages (+ `.module.css`) |
| create | `src/modules/pets/presentation/components/{PetCard,PetForm,PetAvatar}/` | card link, form (PhotoField + fields), photo/initials |
| create | `src/modules/pets/pets-pages.ts` | lazy re-export of the 4 pages |
| create | `src/shared/components/SegmentedField/SegmentedField.tsx` (+ css) | radio group: `label`, `options`, `value`, `onChange`, `error`, `ref` (`{ focus }`) |
| edit | `src/navigation/paths.ts` | `petNew`, `petDetail` (`/pets/:petId`), `petEdit`; `buildPetPath`, `buildPetEditPath` |
| edit | `src/navigation/RootRouter.tsx` (post WC-016), `return-path.ts` | 4 lazy routes in `RequireAccount`; patterns for the 3 new paths |
| edit | `src/data/queries/query-freshness.ts` | `profile: 5 min` (customer-owned data) |
| edit | `src/data/datasource/api-error.ts`, `src/shared/helpers/has-api-error-code.ts` | `PET_NOT_FOUND`, `PET_HAS_APPOINTMENTS` |
| edit | `src/shared/theme/{image-sizes.ts,tokens.css}` | `PET_AVATAR_SIZE_PX` (64) = `--pet-avatar-size` |

## Solution design
- **Routes:** inside `SiteLayout` via `RequireAccount`: `/pets` (title "Meus pets", reason `pets`), `/pets/novo` ("Cadastrar pet", `petForm`), `/pets/:petId` ("Meus pets", `pets`), `/pets/:petId/editar` ("Editar pet", `pets`). Pages lazy via `pets-pages.ts` + a `lazyPage` helper (copy of the dashboard's). Navigation after actions uses `replace` and `state.notice` (`readNotice`, `location-state.ts`); the target shows it once in a `role="status"` line.
- **List (`PetListPage` + `use-pets`):** `Page actions` = `ButtonLink` with icon "plus"; grid `display: grid`, base 1 column, `@media (min-width: 768px)` 2, `(min-width: 1200px)` 3; `PetCard` is a single `<a>` (whole card clickable, `h2` name inside) styled per frame 11 (`card`, `store-row`, `badge bd-n`); no "Ver ficha"/vaccine banner/last bath (no data).
- **Detail (`PetDetailPage` + `use-pet-detail`):** header block avatar + `h1`; rows as `<dl>`; stats wrap (2 per row at 320). "Editar" `ButtonLink` + "Excluir pet" `Button danger`; buttons full width stacked < 768, inline ≥ 768.
- **Form (`PetForm` + `use-pet-form`):** RHF; `SegmentedField` via `useController`; text inputs `TextField`; notes `TextAreaField` with `hint` "N/500" and `isHintError` > 500; `PhotoField` label "Foto do pet", `previewAlt` "Foto de {nome}" or "Foto do pet", status "Foto escolhida. Ela será enviada ao salvar." / "A foto será removida ao salvar."; `validateImageFile` on select. Edit renders the form only after prefill (`useRef` of prefilled id). `catch` order: `PET_NOT_FOUND` → 503 moderation → rejected image → 422 whitelist (`applyApiFieldErrors`, 7 fields) → general `FormAlert` (`getErrorMessageWithRetry`; includes `SERVICE_UNAVAILABLE`, `IMAGE_NOT_FOUND`, `IMAGE_ALREADY_IN_USE`, draft kept). Mutation wraps `saveWithPhoto`.
- **Form layout:** single column; max-width ~640 px centered ≥ 768; Nome/Raça side by side ≥ 1024. Actions bar: Salvar (primary) + Cancelar (secondary link), stacked full width < 768, in normal flow (not sticky) so the tab bar never overlaps.
- **SegmentedField:** `fieldset`/`legend` + native `input type="radio"` visually hidden, labels as pills (`flex-wrap`, gap, min-height 44 px, checked = primary bg / `primary-fg` text, focus ring on `:focus-visible` of the input); `aria-describedby` error on the fieldset, `aria-invalid` on inputs; `focus()` focuses the checked or first input.
- **Cache (MOB-026):** keys `['pets','list']`, `['pets','detail',id]`; both `staleTime: FRESHNESS.profile`. Detail `...listSeed(qc, petsKeys.list(), id)`; `isSeedOnly` + `PET_NOT_FOUND` ⇒ not found + invalidate list and `meKeys.all` once. Create: `setQueryData(detail)`, invalidate list + `meKeys.all`. Update: `setQueryData(detail)` + `restartInFlight(detail)`; fresh list and same `name` → replace row keeping `dataUpdatedAt`, else invalidate list; never `/me`. Delete: remove row from fresh list (else invalidate), `removeDetailWhenUnobserved`, always invalidate `meKeys.all`. 404 on any mutation → invalidate list + `/me`; 409 → nothing. Invalidations in `onSettled` with `void`.
- **PetAvatar:** `<img alt="">` (name is next to it) with `width/height` = `PET_AVATAR_SIZE_PX`; on error/null → initials (first letters, up to 2) in a tinted circle, `aria-hidden`.

## Consumed API contract
Auth: Bearer on all (`../backend/docs/api/pets.md`, `images.md`). Body fields in `pets.md` › Request body.

| Method | Route | Request | Success | Errors handled |
|---|---|---|---|---|
| GET | `/me/pets` | — | 200 `PetResponse[]` (ordered by name) | 401 (session layer) |
| GET | `/me/pets/{pet_id}` | — | 200 `PetResponse` | 400 `MALFORMED_REQUEST`, 404 `PET_NOT_FOUND` → not found |
| POST | `/me/pets` | 7 keys (+ `photo_image_id` if uploaded) | 201 `PetResponse` | 422 `VALIDATION_ERROR` (fields), 404 `IMAGE_NOT_FOUND`, 409 `IMAGE_ALREADY_IN_USE` (general) |
| PUT | `/me/pets/{pet_id}` | 7 keys; `photo_image_id` omitted = keep, `null` = remove | 200 `PetResponse` | 422, 404 `PET_NOT_FOUND` (→ delete upload, list), 404 `IMAGE_NOT_FOUND`, 409 `IMAGE_ALREADY_IN_USE` |
| DELETE | `/me/pets/{pet_id}` | — | 204 | 404 `PET_NOT_FOUND` (= success), 409 `PET_HAS_APPOINTMENTS` (API message) |
| POST | `/images` (multipart `file`) | via `saveWithPhoto` | 201 `{ id, url }` | 413/415/422 `INVALID_IMAGE`/`IMAGE_REJECTED`, 503 `IMAGE_MODERATION_UNAVAILABLE`, 503 `SERVICE_UNAVAILABLE`, 429 |
| DELETE | `/images/{id}` | orphan cleanup (in `saveWithPhoto`) | 204 | ignored |

## Implementation steps
1. Error codes, `FRESHNESS.profile`, data layer + queries (with tests) before any page.
2. `SegmentedField`, service, controllers.
3. Pages, `paths`, routes/returnable patterns (after WC-016 is merged).

## Expected tests (`src/test/`)
- `modules/pets/data/repository`: `toPet` maps all fields, unknown size/sex → `INVALID_RESPONSE`; request DTO has 7 keys, blank notes → `null`, `photo_image_id` absent/`null`/id.
- `modules/pets/service`: validation messages and trim; tri-state both ways; labels/subtitle/accessible name.
- `modules/pets/data/queries`: detail seeded from fresh list (0 GET), invalidated list seeds but refetches; seed + 404 → not found + invalidations; create/update/delete cache writes (row replaced vs invalidated on rename; `/me` only on create/delete/404); 409 touches nothing (freshness with `createQueryClient()` + fake Date).
- `modules/pets/controllers/use-pet-form`: prefill once (refetch with new data keeps typed value); create/edit success navigation + notice; 422 → fields + focus; `IMAGE_REJECTED` → draft `keep` + photo error + focus; 503 moderation → draft kept, second Salvar re-uploads; `PET_NOT_FOUND` after upload → `DELETE /images/{id}` + list; double submit → 1 request.
- `use-delete-pet` + `PetDetailPage`: confirm/cancel focus, 204, 404 = success, 409 shows message.
- Pages: list loading/empty/error/grid, card link names, header action label "Novo" vs accessible name; detail rows; form fields, counter, `aria-describedby`.
- `shared/components/SegmentedField`: radio semantics, arrows, error link, `focus()`.
- Narrow viewport: CSS-module assertions that base rules are 1 column / stacked actions / `flex-wrap` and the 768/1200 `@media` blocks hold 2/3 columns; `css-guard` and `image-sizes` tests green.
- `navigation`: guest on the 4 URLs → prompt with right reason, 0 requests; return path accepted for `/pets/novo`, `/pets/<uuid>`, `/pets/<uuid>/editar`.
- Integration (fake datasources): list → detail (no GET) → edit → save → detail; create with photo → list.

## Risks
- Depends on WC-016 (`RequireAccount`, `return-path.ts`, single `RootRouter`); landing before it means rewriting routes.
- `<dialog>`/layout not reproduced in jsdom: check 320/390/768/1024/1440 and 200% zoom in the browser.
- Bundle: the 4 pages must stay lazy; measure `dist/index.html` after build.

## Assumptions
- A1: Create and edit are two pages sharing `PetForm` (dashboard pattern), not one `PetFormPage`.
- A2: `SERVICE_UNAVAILABLE` (503) on upload uses the general `getErrorMessageWithRetry` message (web helper already excludes it from "check unavailable"), not MOB-032's fixed text; the draft is kept.
- A3: Design items with no data (age, vaccine due date, last bath, "Ver ficha") are dropped; "Vacinado" badge replaces the vaccine banner.
- A4: `SegmentedField` goes straight to `src/shared` (generic form control, booking will reuse it).
- A5: New freshness key `profile` (5 min, refetch on focus) mirrors mobile's `queryPolicies.profile`.
- A6: Detail/edit for a guest use the `pets` reason copy; `/pets/novo` uses `petForm`.

## Blocking questions
