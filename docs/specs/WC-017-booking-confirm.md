# WC-017 — Booking, step 3: confirm with note → confirmed

## Goal
Replace the WC-005 step-3 placeholder (`?passo=confirmar`) with the real confirm step: a summary of the draft, an optional note for the store and "Confirmar agendamento" (`POST /me/appointments`). Every error branch follows the mobile order (MOB-012/014/018/021/022/030). Success goes to `/agenda/:id/confirmado` (design frame 08). This task also defines `appointmentsKeys` (lists/detail), the `Appointment` mapper and the `/agenda/:id` path, which WC-007 reuses.

## Acceptance criteria
- [ ] Given a complete draft on `passo=confirmar`, then h1 "Confira e confirme" shows a card with: the service ("<Serviço>", "<Loja> · <duração>") + an "Alterar" link to step 1; "Quando" "Sábado, 5 de dezembro · 10:30 às 11:15" (end from `slot.endsAt`); "Pet" "Thor · Golden, grande" (breed only if present); "Profissional" "Carla" / "Sem preferência" (no row for `none`); and the price. Under 1024 the ActionBar shows "Total" + price + "Confirmar". From 1024 the WC-005 aside shows Total + "Confirmar agendamento" + "Voltar" (→ step 2). Only one Confirmar is in the a11y tree.
- [ ] Note: `TextAreaField` "Observações para a loja (opcional)", hint "A loja lê antes do atendimento." + counter "n/500" (both linked by `aria-describedby`), `maxLength` 500. A polite live region announces "Restam 50 caracteres." / "Restam 10 caracteres." / "Limite de 500 caracteres atingido." once per threshold crossed. Each edit writes the raw text to `draft.note`, so Back/Forward, reload and the WC-006 round trip keep it. Enter inside the note never submits.
- [ ] Given Confirmar, then the body is built only by `toCreateAppointmentRequestDto`: `service_id`, `pet_id`, `starts_at` = `slot.startsAt`, `professional_id` only for `chosen`, and `customer_note` = the trimmed text, with the key present only when there is text. While pending, both Confirmar buttons have `aria-busy`, the status region says "Confirmando agendamento", and two submits in the same tick send one request.
- [ ] Error order (first match wins, all tested in this order):
  1. 403 `ACCOUNT_REQUIREMENTS_NOT_MET` → `openFromApiError(error)` (WC-006). If it returns `false` (`details: []`), show `FormAlert` with the server message. "Continuar"/"Tentar novamente" in the checklist focuses Confirmar and never re-submits.
  2. 409 `PET_SCHEDULE_CONFLICT` → invalidate availability + appointment lists + pet agenda, stay, show `petScheduleConflictMessage` (port: "Thor já tem um agendamento das 10:00 às 11:00 na loja X. Escolha outro horário.", the date only when it is another day, generic text when `conflict` is unreadable) + "Escolher outro horário" (→ step 2, slot cleared) + "Ver agendamento" (→ `appointmentDetailPath(conflict.appointmentId)`, only when parsed).
  3. 409 `SLOT_UNAVAILABLE` → invalidate availability, `clearFrom('slot')`, go to step 2 with the notice = the server message (fallback "Esse horário não está mais disponível. Escolha outro horário.").
  4. 404 `PROFESSIONAL_NOT_FOUND` → the same handler WC-005 uses on step 2 (clear the professional, refetch professionals, step 1 + "O profissional escolhido não está mais disponível. Escolha outro."), plus invalidate availability.
  5. 422 `PET_SIZE_NOT_ACCEPTED` (by code, before `VALIDATION_ERROR`) → invalidate the service lookup + pets, `clearFrom('pet')`, step 1 with the notice = the server message (fallback "Este serviço não atende o porte deste pet."), and that pet stays disabled (size reason) while the notice is shown. Availability is not invalidated.
  6. 422 `VALIDATION_ERROR`: a `customer_note` detail → field error (`aria-invalid`, linked), focus on the note, and the step stays. Any other detail → invalidate availability, `FormAlert` with its message + "Escolher outro horário".
  7. 404 `SERVICE_NOT_FOUND`/`STORE_NOT_FOUND` → "Serviço não encontrado." + `ButtonLink` "Voltar para a loja" (draft reset on click).
  8. 404 `PET_NOT_FOUND` → "Pet não encontrado." + "Escolher outro pet" (invalidate pets, `clearFrom('pet')`, step 1 with the notice "O pet escolhido não foi encontrado. Escolha outro.").
  9. `NETWORK_ERROR`/`TIMEOUT` → "Não foi possível confirmar agora. Confira em Agenda antes de tentar de novo." + link "Ver agenda" (`paths.agenda`); invalidate appointment lists and availability.
  10. Anything else (429, 503, 5xx) → `getErrorMessageWithRetry` (with `Retry-After`). Confirmar stays enabled = retry.
- [ ] Inline errors render in one block at the end of the content (above the ActionBar, scrolled into view), and `FormAlert` announces them. Focus stays on Confirmar (the note error focuses the note). A new submit clears the previous error.
- [ ] Notices on steps 1–2 (slot taken, size rejected, pet gone, professional gone) use the same in-page notice as WC-005: an always-mounted `role="status"` at the top of the step, focus on the h1 after the step change, and the notice cleared by the next choice. The reconcile guard never adds "Algumas escolhas mudaram" on top, because the stale choice was already cleared.
- [ ] Success → `setQueryData(detail(id))`, invalidate `lists()`, `petUpcomingAll()` and `availabilityKeys.service(storeId, serviceId)`, then `navigate(bookingConfirmedPath(id), { replace: true })`, then reset the draft. The mutation uses `gcTime: 0` and `reset()` in `finally` (the note is personal).
- [ ] `/agenda/:appointmentId/confirmado` (`RequireAccount`, normal SiteLayout, Agenda tab current): one centered column (max 480 px, full width at 320) with a decorative success circle, h1 "Agendamento confirmado", the text "Você encontra este agendamento na sua Agenda.", a card ("<Serviço> · <Pet>", "<Loja> · com Carla" (no "com" for no professional), `StatusBadge` from the status ("Agendado"), and a row with date "Sáb, 5 dez", time "10:30", price), and full-width "Ver na agenda" (`paths.agenda`, primary) and "Voltar ao início" (ghost).
- [ ] The confirmed page right after booking makes 0 requests (cache). On reload: `GET /me/appointments/{id}` → `Loading` "Carregando agendamento". 404 `APPOINTMENT_NOT_FOUND`/400 or a non-UUID id (no request) → "Agendamento não encontrado." + "Ver agenda". Other errors → `ErrorState` + retry.
- [ ] `/agenda/:appointmentId` exists (`RequireAccount` + `PlaceholderPage` "Agendamento" until WC-007). Both new patterns are in `RETURNABLE_PATTERNS`.
- [ ] No horizontal scroll at 320 or at 200% zoom. Targets ≥ 44×44 under 768. The ActionBar respects the safe area and never covers the error block or the note.
- [ ] lint, typecheck, test, build green.

## Scope
**In:** step 3 (summary, note, submit, errors, notices into steps 1–2), the create/get mappers and queries, the confirmed page + route, the detail path + placeholder, `rawDetails` on `ApiError`, error codes.
**Out:** design copy without an API ("Onde"/address, "Pagamento na loja", "Taxa do app", "cancelar sem custo até 2 horas antes", "Aguardando" badge, "Adicionar ao calendário"); push prompt (mobile only); Agenda list/detail/cancel (WC-007); idempotency.

## Context used
- `ctx-convencoes` (`has-api-error-code` only, fail-closed mappers, `setQueryData` + narrow invalidation, lazy pages, `isSubmittingRef` in `modules/pets/controllers/use-pet-form.ts:79`), `ctx-dominio` (single checklist, booking errors, São Paulo time), `ctx-feature-layout-theme` (breakpoints, sticky bars).
- PENDENTES WC-002 (`gcTime: 0` + `expectNoSecretsInMutationCache`), WC-010 (double submit = two `fireEvent.submit` in one `act`), WC-016 (`RETURNABLE_PATTERNS`), WC-008 (visually hidden label suffix).
- Specs WC-005 (draft, `bookingStepPath`, `clearFrom`, step nav/focus, notice, aside, ActionBar), WC-006 (`openFromApiError`, A2), WC-004 (`storeProfilePath`).
- Mobile `ctx-feature-appointments` › Confirmar, Observação, Porte, Agenda do pet. Port `use-booking-confirm.ts` (order, copy), `pet-schedule-conflict.ts`, `appointment-formatters.ts` (conflict message, detail rows, status), `appointments-repository.ts` (`toAppointment`, `toCreateAppointmentRequestDto`), `use-create-appointment-mutation.ts`, `use-booking-success.ts`, `shared/utils/character-limit.ts`. Design `screens-b.html:103-159`.

## Files
| Action | Path | What |
|---|---|---|
| edit | `src/data/datasource/{api-error,to-api-error}.ts` | `rawDetails: unknown` (body `details` as received); codes `SLOT_UNAVAILABLE`, `PET_SCHEDULE_CONFLICT`, `PET_SIZE_NOT_ACCEPTED`, `APPOINTMENT_NOT_FOUND` (+ `STORE_`/`SERVICE_`/`PROFESSIONAL_NOT_FOUND`, `ACCOUNT_REQUIREMENTS_NOT_MET` if still missing) |
| edit | `src/shared/helpers/{has-api-error-code,get-api-error-details}.ts` | re-export the codes + `NETWORK_ERROR`/`TIMEOUT`; `getApiErrorRawDetails(error)` |
| create | `src/shared/utils/character-limit.ts` | port (thresholds 50/10/0, message) |
| create/edit | `modules/appointments/data/{dtos,models}/appointment*.ts`, `repository/appointments-repository.ts`, `datasource/appointments-datasource.ts` | `Appointment`, `toAppointment` (fail closed, unknown status → `UNKNOWN`), `toCreateAppointmentRequestDto`, `create`, `get` |
| edit | `modules/appointments/data/queries/appointments-keys.ts` | add `lists()`, `list(scope)`, `petUpcomingAll()` (prefix of `petUpcoming(id)`), `detail(id)` |
| create | `modules/appointments/data/queries/{use-create-appointment-mutation,use-appointment-query}.ts` | mutation as above; detail `FRESHNESS.live`, id validated |
| create | `modules/appointments/service/{pet-schedule-conflict,appointment-formatters,booking-confirm-copy}.ts` | parser, conflict message, views, copy |
| create | `modules/appointments/controllers/{use-booking-confirm-step,use-booking-confirmed}.ts` | form + submit + `handleError`; confirmed page states |
| edit | `modules/appointments/controllers/use-booking-flow.ts` | notice kinds (slot/size/pet), `rejectedPetId`, go-to-step helpers reused |
| create | `.../components/{ConfirmStep,ConfirmSummaryCard,BookingErrorBlock}/`, `pages/BookingConfirmedPage/*`; delete `ConfirmPlaceholder` | presentational |
| edit | `src/navigation/{paths.ts,RootRouter.tsx,return-path.ts}`, `appointments-pages.ts` | `appointmentDetail`, `bookingConfirmed` + builders; lazy page; placeholder route |

## Solution design
- **Form:** a `<form id>` wraps the note. Both Confirmar buttons are `type="submit" form=<id>`. RHF `useForm<{ customerNote }>` (default `draft.note`), with `isSubmittingRef` set before `mutateAsync` and released in `finally`. The ActionBar button shows "Confirmar" with the visually hidden suffix " agendamento" (WCAG 2.5.3).
- **Mobile-first CSS:** the base is one column: card, note, error block, then the ActionBar sticky last. ≥ 1024 uses WC-005's grid + aside, and the ActionBar is hidden. Tokens only; icon tiles as in the design (calendar, paw, user).
- **Navigation from errors:** reuse WC-005's "go to step n" (history back if the previous entry is that step, else `replace`), so Back never returns to a step-3 entry with an error.
- **rawDetails:** the conflict and size parsers read `getApiErrorRawDetails` (`details[i].conflict` → `{ appointmentId, storeName, startsAt, endsAt }`). `details` (field/message) is unchanged.
- **Confirmed view:** port the mobile `toAppointmentDetailView` subset. Dates use `sao-paulo-time.ts`, price `money.ts`, status label/tone from a ported `statusLabel`/`statusTone` (`SCHEDULED` "Agendado" success, `COMPLETED` "Concluído", `CANCELLED` by customer/store, `UNKNOWN` "Status indisponível" neutral).

## Consumed API contract
| Method | Route | Auth | Request | Success | Errors (`../backend/docs/api/appointments.md`, `errors.md`) |
|---|---|---|---|---|---|
| POST | `/me/appointments` | Bearer | `{ service_id, pet_id, starts_at, professional_id?, customer_note? }` (note trimmed, ≤ 500 UTF-16 units, no U+0000) | 201 Appointment | 400 `MALFORMED_REQUEST`; 403 `ACCOUNT_REQUIREMENTS_NOT_MET` (`details` email_verified/pets); 404 `SERVICE_NOT_FOUND`/`PET_NOT_FOUND`/`PROFESSIONAL_NOT_FOUND`; 409 `SLOT_UNAVAILABLE`/`PET_SCHEDULE_CONFLICT` (`details[0].conflict`); 422 `PET_SIZE_NOT_ACCEPTED` (`details[0].accepted_sizes`), `VALIDATION_ERROR` (`customer_note`, `starts_at`…); 429 + `Retry-After`; 503 + `Retry-After: 1` |
| GET | `/me/appointments/{id}` | Bearer | — | 200 Appointment | 400; 404 `APPOINTMENT_NOT_FOUND` |

Appointment: `{ id, status, cancelled_by, starts_at, ends_at, store{id,name}, service{id,type,name,price_cents,currency,duration_minutes,image_url}, pet{id|null,name,size}, professional{id|null,name}|null, customer_note|null, created_at }`. `customer-notes.md` is the merchant's notes (not used).

## Implementation steps
1. `rawDetails` + codes → mapper, keys, queries (tests) → pure parsers and formatters → controller + step 3 → notices in the flow → the confirmed page and routes.

## Expected tests
- Pure: request DTO (no note key when blank/whitespace, `professional_id` only for chosen); `toAppointment` invalid → `INVALID_RESPONSE`, unknown status; conflict parser (contract shape, bare item, garbage → null); conflict message same day / other day / null; character-limit levels; `to-api-error` keeps `rawDetails`.
- `BookingPage.integration.test.tsx` step 3 (fake datasources, clock 2026-12-01): summary rows (with/without professional); note counter + announcements; draft survives back to step 2 and reload; body sent; single request on double submit; each error branch 1–10 in order (incl. 403 → checklist rows, 403 empty → alert, conflict with/without "Ver agendamento", slot → step 2 + notice + availability GET again, size → step 1 + pet disabled + notice, note 422 → field focus, other 422, service/pet 404 actions, network → "Ver agenda" + invalidation, 429 with Retry-After); success → URL, detail cache, draft reset, `expectNoSecretsInMutationCache`.
- `BookingConfirmedPage` tests: cache hit 0 requests; reload GET; not found / bad id (0 requests); error + retry; no "com" line without professional.
- Narrow viewport: CSS-module checks (base one column + ActionBar sticky last; 1024 ActionBar hidden; confirmed column `max-width` + full-width buttons). `return-path.test.ts`: both new patterns.

## Risks
- `navigate` then draft `reset()` in the same tick: if the guard runs first it may `replace` to step 1. Verify in the browser and in the test that the final URL is the confirmed page.
- Store page "Voltar para a loja" can show the deleted service until its catalog freshness expires (modules don't share keys). WC-005 catches a stale "Agendar".
- `maxLength` on a `<textarea>` is enforced by browsers but not by jsdom paste: also test the 422 path.
- Code names in WC-005/006 may differ once implemented: follow the code.

## Assumptions
- A1: The h1 is "Agendamento confirmado" (mobile), not "Agendamento enviado!": the booking is `SCHEDULED` at once, so there is no "Aguardando" badge or "confirma em instantes" text.
- A2: "Ver na agenda" → `/agenda` (list); "Ver agendamento" (conflict) → `/agenda/:id` (placeholder until WC-007).
- A3: Success replaces the step-3 entry. Back from the confirmed page lands on step 2 with an empty draft → step 1 (no notice).
- A4: The note is kept in the `sessionStorage` draft (per tab, cleared at session end and on success), as WC-005 reserved.
- A5: "Alterar" in the card goes to step 1 (all choices kept).
- A6: For 429/503 there is no automatic retry. The message gives the wait, and the user presses Confirmar again.

## Blocking questions
