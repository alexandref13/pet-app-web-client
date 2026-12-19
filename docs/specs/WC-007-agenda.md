# WC-007 — Agenda: my appointments, detail and cancel

## Goal
Replace the `/agenda` and `/agenda/:appointmentId` placeholders (WC-016/WC-017) with the real pages (MOB-012/028/031/034, design frames 09–10). The first page lists the customer's appointments in two URL-backed tabs, "Próximos" and "Anteriores". The second shows one appointment and lets the customer cancel it while it is still `SCHEDULED` and in the future. Cache behaviour matches the mobile app.

## Acceptance criteria
- [ ] Given a guest opens `/agenda` or `/agenda/<id>`, then `RequireAccount` shows the `LoginPrompt` (`reason="agenda"`, h1 "Agenda") and makes 0 requests. After signing in, the user returns to the same URL (both patterns are in `RETURNABLE_PATTERNS`).
- [ ] `/agenda` shows h1 "Agenda", a `ButtonLink` "Agendar serviço" (plus icon, → `paths.explore`) and a `SegmentedNav` labelled "Agendamentos" with two links: "Próximos" (`/agenda`) and "Anteriores" (`/agenda?aba=anteriores`). The current link has `aria-current="page"`. Following a link pushes a history entry, so Back returns to the other tab. Focus stays on the link. An unknown `aba` value is canonicalised with `replace` to `/agenda`.
- [ ] Each tab fetches only its own scope (`upcoming` / `past`) with `useInfiniteQuery`, 20 per page. The other tab's cache is untouched. Items are deduplicated by id across pages. If more pages exist, a "Mostrar mais agendamentos" button appears (`aria-busy` while loading). A failed load-more shows an inline error and "Tentar novamente", and the loaded items stay.
- [ ] Every list item is a card in a `ul`. It shows a date block (weekday "SÁB" + "05/12", `aria-hidden`), the title "<Serviço> · <Pet>", the line "10:30 · <Loja>" (plus " · <Profissional>" when there is one) and a `StatusBadge`. The title is the only link (stretched over the card) to `appointmentDetailPath(id)`. Its accessible name starts with the visible title and adds a visually hidden ", sábado, 5 de dezembro de 2026 às 10:30" (WCAG 2.5.3).
- [ ] Status labels and tones come from the ported `statusLabel`/`statusTone`: `SCHEDULED` "Agendado" (success), `COMPLETED` "Concluído" (success), `CANCELLED` "Cancelado pelo cliente" / "Cancelado pela loja" / "Cancelado" (danger), and any unknown status "Status indisponível" (neutral). The API puts a `SCHEDULED` appointment whose start has passed in `past`, so it appears under "Anteriores" with "Agendado". The client never moves items between tabs.
- [ ] States: first load shows `Loading` "Carregando agendamentos". An error with no data shows `ErrorState` + retry, and a failed refetch that still has data keeps the list. Empty "Próximos" shows `EmptyState` (calendar icon) "Você ainda não tem agendamentos" / "Agende banho, tosa e outros serviços para seu pet.". Empty "Anteriores" shows "Nenhum agendamento anterior". Both have `ButtonLink` "Explorar lojas" (→ `paths.explore`). An always-mounted polite `role="status"` announces "Carregando agendamentos", then "N agendamentos" (from `total_items`), then "Mais agendamentos carregados".
- [ ] `/agenda/:appointmentId` (Agenda tab current) shows the h1 "<Serviço> · <Pet>" (fallback "Agendamento" while loading or not found) with the status badge next to it, plus a breadcrumb `nav` "Trilha": link "Agenda" → the tab this appointment belongs to (`Próximos` when `SCHEDULED` and in the future, otherwise `Anteriores`), then the current "Sáb, 5 dez" (`aria-current="page"`). It also has a highlight card ("Sábado, 5 de dezembro de 2026" + "10:30 às 11:15") and a `dl` with these rows in this order: Serviço, Loja (the store name is a link to `storeProfilePath(store.id)`), Pet, Profissional (only when present), Duração, Valor and "Sua observação" (last, only when there is text; line breaks kept, `break-word`).
- [ ] Detail data: a valid seed from a fresh list renders with 0 requests. Without one: `GET /me/appointments/{id}`. A non-UUID id makes no request and shows not found. 404 `APPOINTMENT_NOT_FOUND`, or a seed whose first GET returns 404, shows "Agendamento não encontrado." with `ButtonLink` "Ver agenda" and invalidates `appointmentsKeys.lists()` once. Any other error with no data shows `ErrorState` + retry.
- [ ] "Cancelar agendamento" (danger) is shown only when `isCancellable` (`SCHEDULED` and `startsAt > now`). It is never shown for `COMPLETED`, `CANCELLED`, unknown statuses or a past `SCHEDULED`. Activating it opens a `Dialog variant="sheet"` (bottom sheet under 768, centered box from 768) with h2 "Cancelar agendamento?", the description "O horário fica livre para outros clientes." (`aria-describedby`) and the buttons "Cancelar agendamento" (danger) and "Voltar" (secondary, initial focus). Esc or "Voltar" closes it and returns focus to the opener.
- [ ] Confirm: two activations in the same tick send one `POST /me/appointments/{id}/cancel`. While pending, the confirm button has `aria-busy` and Esc is blocked (`isCloseBlocked`). On 200 the dialog closes, the badge becomes "Cancelado pelo cliente", the Cancelar button disappears, focus goes to the h1 and the status region announces "Agendamento cancelado.".
- [ ] Cancel cache (port of `use-cancel-appointment-mutation`): `cancelQueries(detail, exact)` → `setQueryData(detail, response)`. If the `upcoming` list is fresh and fully loaded, remove the row there while keeping `dataUpdatedAt`, then invalidate `list('past')` and `petUpcomingAll()`. Otherwise invalidate `lists()`. Always invalidate `availabilityKeys.service(storeId, serviceId)`.
- [ ] Cancel errors: 409 `APPOINTMENT_NOT_CANCELLABLE` closes the dialog, shows a `FormAlert` with the server message and invalidates the detail and `lists()`. The refetched state decides whether the button stays, and focus goes to the button if it is still there, otherwise to the h1. 404 `APPOINTMENT_NOT_FOUND` shows the not-found state (lists invalidated once). Anything else shows `FormAlert` with `getErrorMessageWithRetry`, keeps the button and returns focus to it.
- [ ] Mobile-first: no horizontal scroll at 320 px or at 200% zoom. The list is one column at every width (cards max 720 px, aligned to the content start). The date block, text and badge wrap without clipping at 320. Under 768: tab links, "Mostrar mais", Cancelar and the dialog buttons are ≥ 44×44 px. From 1024 the detail uses `minmax(0,1fr) 320px` with Cancelar in the aside. Below that, Cancelar is full-width after the rows (not sticky).
- [ ] lint, typecheck, test, build green.

## Scope
**In:** list (both tabs, paging, states), detail, cancel, shared `SegmentedNav`, `agendaPath`, `APPOINTMENT_NOT_CANCELLABLE`, list seed for the detail, removing both placeholders.
**Out:** design copy with no API behind it: section groups "Esta semana"/"Dezembro", the month calendar aside, the vaccine banner, "Aguardando"/"Confirmado" wording, "Conversar", "Remarcar", "Compartilhar", "Histórico", store address/"Rota", "pago na loja" and "Cancelamento grátis até…". Also out: push-driven invalidation (mobile only), upcoming appointments on Início, and pull-to-refresh.

## Context used
- `ctx-convencoes`: has-api-error-code only, fail-closed mappers, `FRESHNESS`, invalidate narrowly, `isSeedOnly`, `ConfirmDialog`/`Dialog` focus, lazy pages, exported copy constants. `ctx-dominio`: São Paulo time. `ctx-feature-layout-theme`: breakpoints, tab bar, `Page`.
- PENDENTES WC-016 (`RequireAccount`, `RETURNABLE_PATTERNS`, `Dialog variant="sheet"` + `descriptionId`), WC-008 (`SegmentedField` = radios; `ButtonLink`; visually hidden suffix), WC-003 (URL params canonicalised with replace, controller without React Router, keep the previous data on error), WC-010 (double submit = two events in one `act`).
- Specs WC-017 (`appointmentsKeys.lists()/list(scope)/petUpcomingAll()/detail(id)`, `toAppointment` with `UNKNOWN`, `use-appointment-query` with the id validated, `statusLabel`/`statusTone`, `appointmentDetailPath`, detail placeholder, `APPOINTMENT_NOT_FOUND`) and WC-005 (`src/modules/appointments`, `availabilityKeys.service`, `sao-paulo-time`, `duration.ts`, `money.ts`).
- Mobile `ctx-feature-appointments` › Status, Cache (MOB-028), MOB-034 sheet. Port `use-my-appointments.ts` (texts, dedupe), `use-appointment-detail.ts` (cancel flow, copy), `appointment-rules.ts`, `appointment-formatters.ts` (`toAppointmentListItemView`, `toAppointmentDetailView`), `appointments-list-cache.ts`, `use-cancel-appointment-mutation.ts`, `use-appointment-query.ts`, `use-appointments-infinite-query.ts`. Design `screens-b.html:161-232`.

## Files
| Action | Path | What |
|---|---|---|
| create | `src/shared/components/SegmentedNav/{SegmentedNav.tsx,.module.css}` | `nav` + list of `Link`s with `aria-current`, same pill look as `SegmentedField` (tokens), `items: {label,to,isCurrent}[]` |
| edit | `src/navigation/{paths.ts,RootRouter.tsx}` | `AGENDA_TAB_PARAM='aba'`, `agendaPath(tab)`; lazy `AgendaPage`/`AppointmentDetailPage` replace the placeholders |
| edit | `src/data/datasource/api-error.ts`, `src/shared/helpers/has-api-error-code.ts` | `APPOINTMENT_NOT_CANCELLABLE` |
| edit | `modules/appointments/data/{dtos,datasource,repository}/appointment*` | `list({scope,page,size})` → `AppointmentPage {items,page,totalItems,totalPages}` (fail closed); `cancel(id)` |
| create | `modules/appointments/data/queries/{appointments-list-cache,use-appointments-infinite-query,use-cancel-appointment-mutation}.ts` | ports (freshness = `FRESHNESS.live`) |
| edit | `modules/appointments/data/queries/use-appointment-query.ts` | seed from `findInFreshAppointmentLists`; seed-only + 404 → no data |
| create/edit | `modules/appointments/service/{appointment-rules,agenda-tabs,appointment-formatters}.ts` | `isCancellable`; `aba` parse/canonical; list/detail views, hidden date suffix, breadcrumb label, tab of an appointment |
| create | `modules/appointments/controllers/{use-agenda,use-appointment-detail}.ts` | list states/announcements; detail + cancel (`now` injectable) |
| create | `modules/appointments/presentation/pages/{AgendaPage,AppointmentDetailPage}/*`, `components/{AppointmentCard,AppointmentInfoList,CancelAppointmentDialog}/*`; edit `appointments-pages.ts` | presentational |
| edit | `src/shared/components/Icon/icons.tsx` | `CashIcon` if missing (info row tiles: calendar, store, paw, user, clock, cash) |

## Solution design
- **Tabs = links, not radios/tabs.** Each tab is its own URL and Back moves between them, so it is navigation: `nav aria-label="Agendamentos"` + links with `aria-current="page"`. `SegmentedField` (native radios inside a form fieldset) and ARIA tabs (roving tabindex, `tabpanel`) don't fit. The page owns the URL (like `ExplorePage`): `parseAgendaTab(searchParams)` → `upcoming|past` + canonical search. The controller receives the scope.
- **List cache:** key `appointmentsKeys.list(scope)`, `FRESHNESS.live`, `initialPageParam 0`, next = `page+1 < totalPages`. `isError` counts only when there is no data. Load-more is ignored while fetching or after a failure (the retry button calls `fetchNextPage({ cancelRefetch: false })`).
- **Seed:** do not use `listSeed` (it reads `data.items`, not infinite `pages`, and seeds from invalidated lists). Port `findInFreshAppointmentLists`: only the exact keys `list('upcoming'|'past')` with status success, fetchStatus idle, not invalidated and age < `FRESHNESS.live`. The newest list wins. `petUpcoming` is never a source.
- **Detail:** it reuses WC-017's query (the confirmed page also gains the seed). `isNotFound` = (404 and no data) or a 404 from cancel. A `useEffect` invalidates `lists()` once when it becomes true. `canCancel` = `!!data && isCancellable(data, now())`.
- **Dialog:** `CancelAppointmentDialog` composes `Dialog variant="sheet"` (like `LoginPromptDialog`) with `descriptionId`, `initialFocusRef` = "Voltar", `isCloseBlocked` while pending and `focusAfterCloseRef` set by the outcome (h1 on success, the button otherwise). `isCancellingRef` guards double submits. Copy constants are exported from the controller (mobile names).
- **CSS:** the base is one column. The card is a flex row: date block 52 px, then text `min-width:0` with `flex:1`, then the badge, which wraps below the text when space is short (`flex-wrap`). Info rows use icon tiles as in the design. 1024 adds the detail grid with the aside. Tokens only, and `@media` only at `breakpoints.ts` values.

## Consumed API contract
| Method | Route | Auth | Request | Success | Errors (`../backend/docs/api/appointments.md`) |
|---|---|---|---|---|---|
| GET | `/me/appointments` | Bearer | `scope=upcoming\|past`, `page` (0-based), `size=20` | 200 `{items: Appointment[], page, size, total_items, total_pages}`. `upcoming` = `SCHEDULED` with `starts_at >= now`, ascending. `past` = everything else, descending | 400 `MALFORMED_REQUEST`, 422 `VALIDATION_ERROR` (prevented) |
| GET | `/me/appointments/{id}` | Bearer | — | 200 Appointment | 400 (not a UUID, prevented), 404 `APPOINTMENT_NOT_FOUND` |
| POST | `/me/appointments/{id}/cancel` | Bearer | no body | 200 Appointment (`CANCELLED`, `cancelled_by: CUSTOMER`) | 400; 404 `APPOINTMENT_NOT_FOUND`; 409 `APPOINTMENT_NOT_CANCELLABLE` (already cancelled or started; also the loser of two parallel cancels) |

Appointment object as in WC-017. `status` may be unknown, which maps to `UNKNOWN`.

## Expected tests
- Pure: `isCancellable` (future/now/past, each status); `parseAgendaTab` (absent, `anteriores`, garbage → canonical); list view (badge per status, professional line, hidden date suffix); detail view (rows order, no Profissional row, note last only with text); tab of an appointment; `findInFreshAppointmentLists` (stale, invalidated, fetching, newest wins, `petUpcoming` ignored); `removeFromFreshUpcomingList` (not all pages loaded → false; keeps `dataUpdatedAt`); repository list/cancel fail closed.
- `AgendaPage.integration.test.tsx` (fake datasources, clock 2026-12-01): guest prompt with 0 requests; tab links + `aria-current` + URL; other tab fetched only when opened; canonical `aba`; load more, dedupe and load-more error; empty states per tab with "Explorar lojas"; error + retry; announcements; COMPLETED/unknown/past SCHEDULED in Anteriores.
- `AppointmentDetailPage.integration.test.tsx`: fresh seed = 0 requests, stale seed = GET; seed + 404 → not found + one lists invalidation; bad id = 0 requests; all rows + store link + note; breadcrumb target per tab; Cancelar hidden for COMPLETED/UNKNOWN/past; dialog open/Esc/Voltar focus; single request on double confirm; success (badge, announcement, focus h1, cache writes per branch, availability invalidated); 409, 404 and 5xx/429 branches.
- `SegmentedNav` semantics. Narrow viewport: CSS-module checks (card `flex-wrap`, list max-width, detail grid only at 1024, sheet variant class). `return-path.test.ts` covers `/agenda/<id>`.

## Risks
- WC-005/017 names may differ once implemented: follow the code and keep the semantics.
- Offset paging: a booking or cancel made elsewhere shifts pages, which dedupe covers. A row removed locally is only safe when every page is loaded (as on mobile).
- A detail left open past its start time still shows Cancelar until the next render. The server 409 path covers it.

## Assumptions
- A1: The URL param is `?aba=anteriores`, and "Próximos" is the bare `/agenda`.
- A2: List badges show for every status, including "Agendado" (task + design). Mobile shows them only when the status is not SCHEDULED.
- A3: There is no master–detail layout at ≥ 1024: the design shows a list + calendar aside, not list + detail. The list stays a single column. "Agendar serviço" shows at every width (mobile parity).
- A4: Paging uses "Mostrar mais agendamentos" (infinite query, as on mobile) rather than numbered pages, so the cancel cache logic ports 1:1.
- A5: The cancel dialog stays open and busy while the request runs (web pattern, like deleting a pet). Mobile closes the sheet first.
- A6: After cancelling, the user stays on the detail, as on mobile.

## Blocking questions
