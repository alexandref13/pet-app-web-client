# QA — WC-008 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (125 files, 1460 tests) · build ✅ (index JS 451 kB, pets chunk 23 kB lazy) · browser pending (orchestrator)

## Acceptance criteria
- [x] List cards, link names, header action — read PetCard/PetListPage/pet-labels + tests; label-in-name issue below (🟡)
- [x] Grid 1/2/3 columns, dashed card ≥ 1200 only — PetListPage.module.css (base 1 col, 768 → 2, 1200 → 3, `.addItem` display none below 1200)
- [x] Empty / loading / error states — PetListPage
- [x] Detail rows, "Nenhum informado", Editar / Excluir pet, no GET from a fresh list — use-pet-query `listSeed`, pets-queries test
- [x] Not found (404 PET_NOT_FOUND, 400 MALFORMED_REQUEST, seed + 404), list and /me invalidated once — use-pet-detail
- [x] Delete: ConfirmDialog, 204, 404 = success with notice, 409/other → FormAlert, focus back on button — use-delete-pet, PetDetailPage
- [x] Create form fields, tri-state starting "Não informado", N/500 counter — PetForm, EMPTY_PET_FORM_VALUES
- [x] Validation (trim, 60/500, size/sex) with mobile messages, aria-describedby, focus on first invalid, 422 mapped — pet-validation, use-pet-form
- [x] Create: 7 keys, optional empty = null, detail setQueryData, list + /me invalidated, replace + notice — repository, use-create-pet-mutation
- [x] Edit: prefilled once per id (ref), PUT 7 keys, detail replace + notice, 404 → list + notice — use-pet-form
- [x] Photo: upload only on save, remove sends null, untouched omits key, file checks — use-pet-form, repository
- [x] IMAGE_REJECTED, 503 moderation (file kept), PET_NOT_FOUND after upload deletes image — use-pet-form + tests
- [x] 320 px / touch targets / tab bar — CSS read (wrap, min-height `--touch-target`, actions in normal flow, tab bar sticky in flow); browser pending
- [x] a11y: native radio fieldset, legend, `aria-invalid`, `aria-busy` via Button `isLoading`, live notice region
- [x] Guest gating + returnable patterns — RootRouter, return-path (+ tests)
- [x] Lint/types/tests/build green, JS < 500 kB

## Required fixes
None.

## Important
- 🟡 `src/modules/pets/presentation/pages/PetListPage/PetListPage.tsx:69` + `src/shared/components/ButtonLink/ButtonLink.tsx` (`shortLabel`) — visible text "Novo" is not contained in the accessible name "Cadastrar pet" (WCAG 2.5.3 Label in Name; voice control "click Novo" fails) → make the accessible name contain the visible text, e.g. visible "Novo" + visually-hidden " pet" (name "Novo pet"), or show "Cadastrar pet". Update the spec/test that asserts the name.

## Suggestions
- 🟢 `PetCard.tsx:21-22` — `<h2>` inside `<span className={styles.body}>` breaks the phrasing-content model (and `aria-label` on the link hides the heading text); use a `<div>` for `.body` and keep the heading.
- 🟢 `src/test/modules/pets/presentation/pages/PetCreatePage`, `PetEditPage` and `components/PetCard` are empty folders; covered by integration/controller tests — remove them or add small page tests.
- 🟢 Cancelar on edit goes to the detail (spec says the list for the form); sensible, record it in the spec.

Deviations judged OK: avatar inside first card under h1; ButtonLink `icon` (aria-hidden) / `shortLabel` (apart from the 🟡); `pet-not-found-cache.ts` + `PetNotFound`; `useRouteNotice` (read once, cleared from history, region mounted before text); Cancel targets; segmented checked style (check mark + light orange, not color-only); prefill pattern (ref per id + `reset`).

## Learnings for context
- `useRouteNotice` (`src/navigation/use-route-notice.ts`) reads `location.state.notice` once, clears it with a replace navigation and shows it 100 ms after mount in a pre-mounted `role="status"`.
- `ButtonLink` supports `icon` and `shortLabel` (short visible < 768, full label visually hidden) — `src/shared/components/ButtonLink/ButtonLink.tsx`.
- `pets-list-cache.ts` `writeFreshPetsList` keeps `dataUpdatedAt` so local writes don't extend freshness — `src/modules/pets/data/queries/pets-list-cache.ts`.
- `/pets/novo` matches both `petNew` and `petDetail` in `RETURNABLE_PATTERNS`; intended — `src/navigation/return-path.ts`.

---

# QA — WC-008 (round 2, targeted)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (125 files, 1463 tests) · build ✅ (index JS 451.55 kB, pets chunk 23 kB lazy)

## Round 1 items
- [x] 🟡 Label in Name — `ButtonLink.tsx` `shortLabel` + `shortLabelSuffix`: visible "Novo" + suffix " pet" (name "Novo pet" < 768), "Cadastrar pet" ≥ 768 (CSS `@media (min-width: 768px)` swaps the labels, inactive one `display: none`). Orchestrator confirmed the name at 320 in the browser.
- [x] Detail at 320 (avatar stacked, tiles wrap without mid-word break) — confirmed by the orchestrator in the browser.
- [x] Empty copy without "compras" — `use-pets.ts:8` "Cadastre seu primeiro pet para agendar serviços."; no "compras" left in `src/modules/pets`.
- [x] 🟢 PetCard `.body` is a `<div>` (`PetCard.tsx:19`), `<h2>` kept.
- [x] 🟢 Empty test folders (PetCreatePage, PetEditPage, PetCard) removed; none left under `src/test/modules/pets`.

## Remaining
No 🔴, no 🟡.

## Suggestions
- 🟢 PetCard link name seen as "TThor…" in the browser: in code the initials are already `aria-hidden` (`PetAvatar.tsx:34`) and the link has `aria-label={pet.accessibleName}`, so the code should not produce it. Recheck on a fresh build. If it persists, drop the `aria-label` or confirm which node adds it (not blocking).
