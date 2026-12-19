# WC-006 — Account requirements checklist before booking

## Goal
Before booking, the user sees **everything missing at once** (verified e-mail, at least one pet) in a single checklist: a bottom sheet under 768 px and a dialog from 768 px. Each pending item opens the page that fixes it and then brings the user back to the booking, with the checklist reopened and the selection kept. The checklist is a reusable hook plus a dialog. WC-005/WC-017 call it from "Agendar" and from the confirm `403`. Behaviour is ported from MOB-014/025.

## Acceptance criteria
- [ ] Given a signed-in user with an unverified e-mail **and** no pet, when the booking page starts, then one checklist opens listing both rows ("Confirme seu e-mail", "Cadastre um pet"), each "Pendente" with its action, and the summary "2 itens pendentes". Rows never appear one after another.
- [ ] Given cached `/me` that says something is missing, when the booking page mounts, then `/me` is revalidated once (it joins a request already in flight) and the checklist opens only if the item is still missing after that. Given nothing is missing, then no checklist opens and the host may start.
- [ ] Given the confirm request answers `403 ACCOUNT_REQUIREMENTS_NOT_MET`, when the host calls `openFromApiError(error)`, then the rows come from `details` (`email_verified`→e-mail, `pets`→pet; unknown fields → server rows with their `message`, deduped by field, after the known ones), `/me` is force-refetched, and a known row shows "Pronto" only with `/me` data newer than the 403. The function returns `false` (and opens nothing) for any other error.
- [ ] Given a server row, then it shows the server message and "Pendente", has no action and is never "Pronto". When every known row is done and server rows remain, the primary button reads "Tentar novamente" and the note "Se você já resolveu os itens acima, tente novamente." is shown.
- [ ] Given a known pending row, then "Continuar" has `aria-disabled="true"`, is described by "Disponível quando todos os itens estiverem prontos" and does nothing when activated. Given all rows are done, then "Continuar" closes the checklist and calls the host's `onContinue`.
- [ ] Given the e-mail row, when the user activates "Verificar agora", then they go to `/confirmar-email` without any code being sent (no `codeJustSent`, no resend request). There, "Continuar" (after confirming) and "Agora não" go back to the booking path with the checklist reopened and the selection the host passed in.
- [ ] Given the pet row, when the user activates "Cadastrar pet", then they go to `/pets/novo`. Saving goes back to the booking path (not `/pets`), and so does "Cancelar", with the checklist reopened and the selection kept.
- [ ] Given the user comes back from either page, by the page's buttons **or** the browser Back button, then the checklist reopens with the same rows (including server rows and `reportedAt`), `/me` is fetched at most once (skipped if `/me` got data after the user left and is not invalidated), and the fixed row shows "Pronto".
- [ ] Given the pending count drops while the checklist is open, then the new summary is announced through a `role="status"` region that is always mounted inside the dialog.
- [ ] Given `/me` fails with no data while the checklist is open, then a `FormAlert` with the error message and a "Recarregar dados" button appear, and the rows stay usable. Given it fails at start with no data, then the checklist stays closed and the hook exposes `gate: 'unavailable'` + `retry`.
- [ ] Given "Agora não", the close button (≥ 768 only) or Esc, then the checklist closes, `onDismiss` runs, and focus goes to the host's `focusAfterCloseRef`, or else to the opener.
- [ ] Given the checklist is open, then focus is trapped in it, starts on the `h2` title (which names the dialog; the summary describes it), and Tab order is rows → primary → "Agora não". The rows are a `<ul>` list; each status is text ("Pendente"/"Pronto") and the icons are `aria-hidden`.
- [ ] Given a width under 768 px, then the checklist is a bottom sheet (with safe-area padding, content scrolls inside it, targets ≥ 44×44 px, no horizontal scroll at 320 px or at 200% zoom). Given ≥ 768 px, then it is a centered dialog with a close button. This uses `Dialog variant="sheet"`.
- [ ] Given a tampered `location.state` (wrong types, unknown items, a `returnTo` outside `RETURNABLE_PATTERNS`), then it is ignored: no reopen, and the target pages fall back to their normal destinations.
- [ ] lint, typecheck, test and build are green.

## Scope
**In:** requirement rules and 403 mapping (booking only), the `/me`-based requirements query, the checklist hook and dialog, the return contract in navigation state, edits to Confirmar e-mail and Cadastrar pet so they return, and wiring into the booking placeholder route (WC-004) so the checklist can be checked in the browser.
**Out:** the booking steps and the confirm call (WC-005/WC-017); the `purchase` action and the address row (v1 is booking only); the phone, address and vaccine rows from the design (no API); any automatic re-submit after "Tentar novamente".

## Context used
- `ctx-convencoes`: modules don't import each other, so cross-module pieces go to `shared`/`navigation`. Error checks only through `shared/helpers/has-api-error-code`. `Dialog` and focus rules apply. `/me` has a single owner (`useMeQuery`, `READER_OPTIONS`).
- `ctx-dominio`: `ACCOUNT_REQUIREMENTS_NOT_MET` returns everything at once. Booking = e-mail + pet.
- `ctx-feature-auth-session`: Confirmar e-mail reads its navigation state once and invalidates `meKeys.all` on success.
- PENDENTES WC-016: `useAccountGate` + `LoginPromptDialog` are the pattern for a hook and dialog in `src/navigation`. `Dialog variant="sheet"` and `descriptionId` exist. The return path lives only in navigation state (`toSafeReturnPath`). In jsdom, Esc needs a manual `cancel` event. PENDENTES WC-008: pet creation invalidates `/me` (`pet_ids`), and `useRouteNotice` is the read-once-then-replace pattern.
- Mobile `ctx-feature-account` › "Checklist" (MOB-014/025): `../mobile/src/shared/helpers/account-requirements.ts`, `../mobile/src/data/queries/use-account-requirements.ts`, `../mobile/src/modules/account/service/account-requirements-formatters.ts` (copy, `isRequirementDone`, view), `.../controllers/use-account-requirements-checklist.ts`, `.../AccountRequirementsScreen.tsx`. Port the rules and copy. Only navigation changes for the web (`blur`/`focus` → `leftAt` in navigation state).
- Design frame 12 (`../design/web-client-v1/screens-b.html:261`): sheet over the booking route, with a title, a subtitle, icon tiles (success/warning bg), a link action per row, a primary button, a ghost "Agora não", and the X shown only from md.

## Files
| Action | Path | What |
|---|---|---|
| create | `src/shared/helpers/account-requirements.ts` | port of the mobile file, `booking` only: `AccountRequirement` (`email`/`pet`), `missingRequirements`, `requirementsFromApiError` → `{ items, others }` or null |
| create | `src/shared/helpers/account-requirements-view.ts` | port of the mobile formatters (copy constants, `isRequirementDone`, `pendingSummary`, `toRequirementsChecklistView`), with web copy (no "Toque") |
| create | `src/data/queries/use-account-requirements.ts` | port: `useMeQuery({ isReader: true })` → `missing`, `hasData`, `dataUpdatedAt`, `isUnavailable`, `refresh()`, `revalidate({ unlessUpdatedAfter? })` |
| create | `src/navigation/requirements-return.ts` | types `RequirementsResume`/`RequirementsLinkState`; `readRequirementsResume(state)` and `readRequirementsLink(state)` (validated, fail closed) |
| create | `src/navigation/use-account-requirements-checklist.ts` | host hook (API below) |
| create | `src/navigation/AccountRequirementsDialog.tsx` + `.module.css` | presentational; `Dialog variant="sheet"` |
| create | `src/shared/components/RequirementRow/RequirementRow.tsx` + css | `<li>` row: tile + icon, title, description, status text, `ButtonLink` action |
| edit | `src/shared/helpers/has-api-error-code.ts`, `src/data/datasource/api-error.ts` | export `ACCOUNT_REQUIREMENTS_NOT_MET`; export `isApiError`/details access through the helper |
| edit | `src/navigation/AfterSignInRedirect.tsx` (`VerifyEmailLocationState`), `src/modules/auth/controllers/use-verify-email-form.ts` | accept `resume`; `leave()` = `navigate(returnTo, { replace: true, state: { requirementsResume } })` |
| edit | `src/modules/pets/presentation/pages/PetCreatePage/PetCreatePage.tsx`, `.../components/PetForm/PetForm.tsx` | read `readRequirementsLink`; save and cancel return to `returnTo` with the resume (`PetForm` gains `cancelState`) |
| edit | booking placeholder route from WC-004 (`RootRouter.tsx` or its page) | uses the hook (start check) so it can be checked in the browser; WC-005 replaces it |

## Solution design
- **Hook API** (`useAccountRequirementsChecklist({ action: 'booking', getSelection, onContinue, onDismiss, focusAfterCloseRef, checkOnStart = true })`) returns `{ gate: 'checking'|'ready'|'blocked'|'unavailable', retry, open(), openFromApiError(error): boolean, resumedSelection, dialogProps }`. The host renders `<AccountRequirementsDialog {...dialogProps} />`. The host must not start the steps until `gate === 'ready'`. While `blocked` and closed, the host offers a "Ver pendências" button that calls `open()` (that's WC-005).
- **Start:** on mount, `revalidate()` once. When the revalidation settles: if anything is missing, auto-open with `items = missing` and no `reportedAt`; otherwise `gate: 'ready'`.
- **Return contract (navigation state only):** a row link goes to `paths.verifyEmail` or `paths.petNew` with `{ returnTo: toReturnPath(location), resume }`. `resume = { action, items, others, reportedAt?, leftAt, selection }`, where `selection` is a flat record of `string|number|boolean|null` from `getSelection()` (max 20 keys; strings ≤ 1000 chars, so the note fits). On click (not at render), the hook (1) replaces the current entry's state with `{ requirementsResume: resume }` so the browser Back button also restores it, then (2) pushes the target. Modifier/middle clicks fall back to the plain `href`. The target pages return with `navigate(returnTo, { replace: true, state: { requirementsResume: resume } })`. `returnTo` must pass `toSafeReturnPath`, and the booking pattern comes from WC-004.
- **Resume on the host:** read once (`useState`). When present, reopen with its rows, `reportedAt` and `revalidate({ unlessUpdatedAfter: leftAt })`, and expose `resumedSelection`. `requirementsResume` is removed from the entry (replace, other state kept) only when the checklist closes. A reload while it is open reopens it.
- **403:** `openFromApiError` → `requirementsFromApiError`. On a match it sets `reportedAt = Date.now()`, opens, calls `refresh()` and returns `true`.
- **Dialog layout (mobile-first):** title "Falta pouco para agendar"; summary (`descriptionId`); the design subtitle "Resolva tudo de uma vez e volte para continuar o agendamento."; then `FormAlert` + "Recarregar dados" when unavailable; the `<ul>` of rows; the retry note; primary; quiet "Agora não"; the X only ≥ 768 (`aria-label="Fechar"`). Row tile: done = `CheckCircleIcon` on success bg, pending = `MailIcon`/`PawIcon`, server = `AlertTriangleIcon` on warning bg. Under 768 the action wraps below the text. Tokens only.
- **Row actions:** "Verificar agora" / "Cadastrar pet" are links (`ButtonLink`), described by the row title (`aria-describedby`). Done rows have no action.

## Consumed API contract
| Method | Route | Auth | Used for | Responses |
|---|---|---|---|---|
| GET | `/me` (`../backend/docs/api/users.md`) | Bearer | `email_verified`, `pet_ids.length` | 200; 401 handled by session |
| (any) | booking `POST /me/appointments` (`appointments.md`), called by WC-017 | Bearer | 403 mapping only | `403 ACCOUNT_REQUIREMENTS_NOT_MET`, `details[]` in fixed order: `{field:"email_verified", message:"Confirme seu e-mail."}`, `{field:"pets", message:"Cadastre um pet."}`; other fields (e.g. `addresses`) → server rows (`errors.md#account-requirements-api-015`) |

## Implementation steps
1. Helpers, view and query (pure, with tests) → the return contract → the hook and dialog → the Confirmar e-mail and Cadastrar pet edits → wiring into the placeholder.

## Expected tests
- `account-requirements.test.ts`: missing by state; 403 → items in order, dedupe, unknown/`addresses` → others; non-403 → null.
- `account-requirements-view.test.ts`: done only with data and `dataUpdatedAt > reportedAt`; summary 0/1/n; Continuar vs Tentar novamente; server row never done.
- `use-account-requirements.test.tsx`: `revalidate` skips when data is newer than `unlessUpdatedAfter` and not invalidated, and otherwise refetches (joining in-flight); `refresh` forces.
- `requirements-return.test.ts`: valid round trip; tampered items/others/selection/`returnTo` → null.
- `AccountRequirementsDialog.test.tsx`: list semantics; statuses as text; `aria-disabled` Continuar + description; live region announces when the count drops; FormAlert + Recarregar; Esc (manual `cancel`) → `onDismiss` and focus returned; X only in the ≥ 768 markup (class check).
- `use-account-requirements-checklist` integration (`MemoryRouter`, a host stub at a booking-pattern path, fake datasources): start with both missing → both rows, 1 GET `/me`; nothing missing → no dialog; 403 → rows + force refetch; e-mail row → `/confirmar-email` with no resend request → "Agora não" → back with the dialog open and the selection equal; pet row → save → back, pet row "Pronto", ≤ 1 GET `/me`; browser Back (`navigate(-1)`) restores too; reload while open → reopens.
- `VerifyEmailPage.test.tsx` / `PetCreatePage.test.tsx`: with the resume state they return to `returnTo` with it; without it, current behaviour is unchanged.
- Narrow viewport: the sheet class under 768 and the action wrap (class/markup assertion).

## Risks
- Two navigations in one click (replace, then push) can coalesce in React Router 8. Verify in the browser that both history entries are correct. If they coalesce, push the target from an effect after the replace commits.
- The stub `<dialog>` in jsdom doesn't trap focus. Trap and return must be checked in the browser at 320/390/768/1024/1440.
- This depends on WC-004 (`paths.booking`, `RETURNABLE_PATTERNS`). Without it, `toSafeReturnPath` rejects the booking path and nothing returns.

## Assumptions
- A1: The primary button keeps the mobile labels ("Continuar"/"Tentar novamente") rather than the design's "Resolver pendências", because each row already has its own action.
- A2: "Tentar novamente" closes the checklist and calls `onContinue`. The host focuses its confirm button and does not re-submit on its own.
- A3: The selection is carried as a flat, JSON-safe record defined by WC-005/WC-017. WC-006 only validates its shape.
- A4: The checklist opens over the booking route (design frame 12), not on the store page. "Agora não" leaves the user on the booking page in `blocked`.
- A5: No "Pet cadastrado." notice on return. The row turning "Pronto" plus the live announcement replaces it.

## Blocking questions
