# WC-005 — Booking, steps 1–2: pet and professional → date and time

## Goal
Replace the booking placeholder at `/lojas/:storeId/agendar?servico=<id>` with the real flow (MOB-012/018/021/030). Step 1 is pet (size rule) + professional (gate), and step 2 is day + time (pet conflicts hidden). The route is the same at every width: a focused flow under 768 and a 380 px summary column from 1024. This task also defines the draft/URL contract that step 3 (WC-017) consumes.

## Acceptance criteria
- [ ] Given a signed-in user opens the booking URL, then the WC-006 gate runs first and the steps render only at `gate === 'ready'`. `checking` → `Loading` "Verificando sua conta". `blocked` → button "Ver pendências" (`open()`). `unavailable` → `ErrorState` + retry. Once `ready` has been reached, the flow latches it (the WC-006 `gate` stays live and can go back to `blocked` on a later `/me`): the steps stay mounted and keep their draft; a requirement lost mid-flow surfaces through the confirm 403 (`openFromApiError`), not by unmounting the steps. Guests: `RequireAccount` (unchanged).
- [ ] Given `servico` is missing, not a UUID or not in the store's services (or 400/`STORE_NOT_FOUND`), then the page shows "Este serviço não está mais disponível." + `ButtonLink` "Voltar para a loja". Any other lookup failure → `ErrorState` + retry.
- [ ] Step 1, pets: a radio group (`fieldset`/`legend` "Pet", native radios as cards, the whole card clickable, arrow keys move). A pet whose size is not accepted is `disabled` with "Este serviço não atende porte grande" (`aria-describedby`). The hint "Este serviço atende porte pequeno e médio." appears only when not all sizes are accepted. The "Cadastrar outro pet" card goes to `/pets/novo`, and saving or cancelling there comes back here.
- [ ] Given no compatible pet, then `EmptyState` "Nenhum pet compatível" + hint + "Cadastrar pet" appears above the disabled cards.
- [ ] Step 1, professional (`resolveProfessionalStep`): failure/`OFF` → no section, `none`. `ON`+1 → no section, `chosen` (summary "Profissional: Carla"). `ON`+0 → `EmptyState` "Nenhum profissional disponível para este serviço". `ON`+2+ → radio group "Profissional" with "Sem preferência" ("Qualquer profissional disponível") first, then the server order, nothing preselected.
- [ ] Given a step is incomplete, when Continuar is activated, then nothing navigates and focus goes to the first missing group, which shows a linked message ("Escolha um pet." / "Escolha um profissional." / "Escolha um horário."). Given step 1 is complete, then Continuar pushes `passo=horario`.
- [ ] Step 2: `from` = São Paulo today (fixed for the life of the flow), pages of 15 days up to `from+59`. Pages are fetched automatically while no loaded day has a free slot (≤ 4 GETs). After that, "Mostrar mais dias" (`aria-busy`, inline error + "Tentar novamente", hidden on the last page).
- [ ] Slots overlapping the pet's upcoming `SCHEDULED` appointments (`[start, end)`) are hidden, and day counts use what remains. A day with 0 slots is a disabled chip "Sem horários". A pet-agenda failure → no filter, no error UI. Loading = availability or agenda pending.
- [ ] DayPicker: radio group "Dia", chips with weekday + "5/12" + "N horários". The first available day is auto-selected if the draft has none. SlotGrid: radio group "Horário" for that day, grouped Manhã (< 12:00) / Tarde (< 18:00) / Noite, empty groups hidden. Chips ≥ 44 px tall under 768, ≥ 2 columns at 320.
- [ ] An always-mounted polite `role="status"` announces "Carregando horários", then "N horários em 5 de dezembro", and "Mais dias carregados".
- [ ] Step 2 errors without data: store/service not found → the unavailable state. `PROFESSIONAL_NOT_FOUND` → clear the professional, refetch professionals, `replace` to step 1 with "O profissional escolhido não está mais disponível. Escolha outro." Other errors → `ErrorState` + retry (availability and agenda). Cached data + a failed refetch → keep the data. Nothing free in 60 days → `EmptyState` "Sem horários nos próximos 60 dias" (+ "Escolher outro profissional" when the gate is `choose`).
- [ ] Reload / deep link with `passo=horario|confirmar` rebuilds the still-valid draft (`reconcileDraft`). When something is missing, `replace` to the first incomplete step. "Algumas escolhas mudaram. Confira e continue." only when a stored choice was dropped. An empty draft → step 1, with no notice.
- [ ] Browser Back/Forward moves between steps and keeps the selections. Top-bar back: on step n>1 → step n−1 (history back if the previous entry is that step, otherwise `replace`); on step 1 → the store page. Close (X) resets the draft and goes to the store page. Focus goes to the `h1` after every step change.
- [ ] Under 768: `SiteHeader` and the tab bar are hidden on this route. The top bar has "Voltar" / "Agendar · Passo N de 3" / "Sair do agendamento" (all ≥ 44×44). The sticky `ActionBar` (safe-area, never covers content) shows Total + price (step 1) or "Sáb, 5 dez · 10:30" + price (step 2) + Continuar. 768–1023: normal header + ActionBar. ≥ 1024: `minmax(0,1fr) 380px`, sticky card h2 "Resumo" (Loja, Serviço, Pet, Profissional only for chosen/any, Data "a escolher"/value, Total, Continuar, "Voltar" on step 2), no ActionBar. Only one Continuar is in the a11y tree. No horizontal scroll at 320 px or at 200% zoom.
- [ ] Stepper: one `ol` "Etapas do agendamento" with `aria-current="step"`. Dots under 768 (labels visually hidden), labelled steps with ✓ from 768.
- [ ] `passo=confirmar` with a complete draft renders a step-3 placeholder (summary + "Em breve") until WC-017. Session end clears the draft (memory + storage).
- [ ] lint, typecheck, test, build green.

## Scope
**In:** `modules/appointments` (data, rules, controllers, page, steps 1–2), the pets list moved to `src/data`, the draft store + URL contract, shared Stepper/ActionBar/ChoiceChip/DayPicker/SlotGrid, the focused layout, the return from "Cadastrar pet", replacing the WC-006 placeholder wiring.
**Out → WC-017:** confirm, note UI, POST and its notices (slot taken, size rejected, pet gone); WC-005 only reserves the draft fields/actions. Also out: month arrows, ratings/roles, store photo/address in the summary (not in the service response).

## Context used
- `ctx-convencoes` (modules don't import each other → `src/data`; `FRESHNESS`; error checks via `has-api-error-code`; fail-closed mappers; lazy pages; `Page.titleRef`), `ctx-dominio` (time zone, public routes, single checklist), `ctx-feature-layout-theme` (sticky tab bar, CSS-hidden navs, `breakpoints.ts`).
- PENDENTES WC-008 (`SegmentedField` radios, arrows in user-event), WC-016 (`RequireAccount`, `RETURNABLE_PATTERNS`), WC-009 (`Avatar`). Specs WC-003/004 (`storeProfilePath`, `paths.booking`, `duration.ts`, `STORE_NOT_FOUND`, service mapper rules), WC-006 (hook API, `selection`).
- Mobile: port `appointments/service/{booking-window,pet-schedule,booking-professional}.ts`, `shared/helpers/professional-step.ts`, `availability-repository.ts`, states of `use-booking-{date,time}.ts`, `toDayChipView`/`slotCountLabel` (`appointment-formatters.ts`), size texts (`pets/service/pet-labels.ts`). Design frames 05–06 (`screens-b.html:5-101`).

## Files
| Action | Path | What |
|---|---|---|
| move | `modules/pets/data/{models/pet,dtos/pet-dto,datasource/pets-datasource,repository/pets-repository,queries/pets-keys,queries/use-pets-query}.ts` → `src/data/…` | imports only; same key `['pets','list']`; tests → `src/test/data/…` |
| create | `modules/appointments/data/{dtos,models,datasource,repository}/` | service lookup, availability, professionals, pet upcoming |
| create | `modules/appointments/data/queries/` | `appointmentsKeys` (`all=['appointments']`, `petUpcoming(id)`), `availabilityKeys` (`service(s,sv)` prefix, `range(s,sv,profId,from)`), professionals and service-lookup keys + hooks |
| create | `modules/appointments/service/{booking-window,pet-schedule,professional-step,booking-professional,booking-formatters,booking-draft,booking-steps}.ts` | ports; pet option view; periods; `reconcileDraft`, `firstIncompleteStep`, selection record; `passo` parse |
| create | `modules/appointments/controllers/{use-booking-flow,use-booking-pet-step,use-booking-date-step}.ts` | flow (service, gate, hydration, guard, nav, focus) + step views |
| create | `modules/appointments/presentation/pages/BookingPage/*`, `components/{BookingTopBar,BookingSummary,PetOption,ProfessionalOption,PetStep,DateStep,ConfirmPlaceholder}`, `appointments-pages.ts` | page + components |
| create | `src/shared/components/{Stepper,ActionBar,ChoiceChip,DayPicker,SlotGrid}/` | presentational; views + `name`/`value`/`onChange` |
| create | `src/store/use-booking-draft-store.ts` | Zustand + `sessionStorage` `petapp.booking-draft` (v1, validated, fail closed) |
| edit | `src/app/use-clear-cache-on-session-end.ts` | also resets the draft |
| edit | `src/navigation/{paths.ts,RootRouter.tsx,SiteLayout/SiteLayout.tsx(+css)}` | `bookingStepPath`; lazy `BookingPage` in `RequireAccount`; `useMatch(paths.booking)` → focused class |
| edit | `src/navigation/requirements-return.ts`, `PetCreatePage.tsx` | link state with `resume: null` = return only |
| edit | `data/datasource/api-error.ts`, `shared/helpers/has-api-error-code.ts`, `Icon/icons.tsx` | `SERVICE_NOT_FOUND`, `PROFESSIONAL_NOT_FOUND`; chevron-left, arrow-right, clock, sparkle icons |

## Solution design
- **URL.** `passo` absent/unknown → 1, `horario` → 2, `confirmar` → 3 (design values), built only by `bookingStepPath(storeId, serviceId, step)`. Continuar pushes with state `{ bookingFrom: n }` (marks "back = history back").
- **Pets → booking:** shared `usePetsQuery` in `src/data`. It uses the same cache as `/pets`, so a pet created via WC-006 or "Cadastrar outro pet" invalidates `['pets','list']` and appears here, and a fresh list costs 0 GETs.
- **Draft (contract for WC-017):** `{ storeId, serviceId, petId, professional: {kind:'none'|'any'}|{kind:'chosen',id,name}|null, date, slot: {startsAt,endsAt,localTime}|null, note }`. Actions: `start(storeId, serviceId)` (a different service resets), `selectPet`/`selectProfessional` (clear date+slot), `selectDate` (clears slot), `selectSlot`, `setNote`, `clearFrom('pet'|'professional'|'date'|'slot')`, `hydrate(record)`, `reset()`. WC-017 reads the draft and the same queries, and goes back with `clearFrom` + `bookingStepPath`.
- **Selection record (WC-006):** flat keys `storeId, serviceId, petId, professionalKind, professionalId, professionalName, date, slotStartsAt, slotEndsAt, slotLocalTime, note`. On mount, precedence is resumed selection (same service) > stored draft (same service) > empty.
- **Rebuild (`reconcileDraft`, pure):** pet only if listed and its size is accepted. Professional: on gate skip, force the skip choice; `any` only with 2+; `chosen` only if the id is listed (name refreshed). Date only if a free slot remains after the filter (pages fetched until covered, ≤ 4). Slot only if its `startsAt` is still in the filtered day. The guard runs only on settled queries.
- **Service lookup:** there is no public `GET /services/{id}`, so scan `GET /stores/{id}/services?size=50` (≤ 4 pages) for the id, `catalog`. Mapper as WC-004 (`accepted_sizes` absent/null = all, `[]` → `INVALID_RESPONSE`, unknown codes dropped). Store name = `service.store.name`.
- **Queries:** professionals, availability (`useInfiniteQuery`) and pet agenda use `FRESHNESS.live` + `retry: false`. Professional mode unknown → `OFF`. Pet agenda: `size=50`, ≤ 4 pages, only `SCHEDULED` of that pet, unreadable items dropped. `professional_id` is sent only for `chosen`. The availability repository rejects `time_zone !== 'America/Sao_Paulo'` and bad date/time. `now` can be injected into the flow controller; `saoPauloToday` comes from `shared/utils/sao-paulo-time.ts`.
- **CSS (mobile-first):** base is one column, top bar, content, then ActionBar `sticky; bottom: 0` last. Grids without `@media`: pets `repeat(auto-fill, minmax(min(100%,240px),1fr))`, days `minmax(72px,1fr)`, slots `minmax(80px,1fr)`. 768: top bar hidden, labelled stepper. 1024: 2 columns, sticky aside, ActionBar hidden. Selected = `SegmentedField` look; tokens only.

## Consumed API contract
| Method | Route | Auth | Request | 200 | Errors |
|---|---|---|---|---|---|
| GET | `/stores/{id}/services` (`services.md`) | public | `page`, `size=50` | page of `{id, store{id,name}, type, name, price_cents, duration_minutes, accepted_sizes, image_url}` | 400, 404 `STORE_NOT_FOUND` |
| GET | `/stores/{id}/services/{sid}/professionals` (`professionals.md`) | public | — | `{professional_mode: ON\|OFF, items:[{id,name,image_url}]}` | 400, 404 `STORE_NOT_FOUND`/`SERVICE_NOT_FOUND` |
| GET | `/stores/{id}/services/{sid}/availability` (`services.md`) | public | `from`, `to` ≤ from+14 and ≤ today+59, `professional_id?` | `{time_zone, days:[{date, slots:[{starts_at, ends_at, local_time}]}]}` | 400; 404 `STORE_`→`SERVICE_`→`PROFESSIONAL_NOT_FOUND`; 422 prevented |
| GET | `/me/appointments?scope=upcoming&pet_id=&size=50` (`appointments.md`) | Bearer | follow `total_pages` | page of `{status, starts_at, ends_at, pet{id}}` | 404 `PET_NOT_FOUND`/422 → no filter |
| GET | `/me/pets` (`pets.md`) | Bearer | — | array of Pet | as WC-008 |

## Implementation steps
1. Pets move first, in isolation, tests green → data + pure services with tests → store + URL → shared components → controllers, page, route, layout.

## Expected tests
- Pure: `booking-window`, `pet-schedule` (touching = free; non-SCHEDULED ignored), `professional-step` (failure/OFF/1/0/2+), `booking-formatters` (size reason/hint, periods, counts), `booking-steps`, `booking-draft` (`reconcileDraft` drops each stale choice; `firstIncompleteStep`; record round trip; tampered → null).
- Repositories: availability fails closed; lookup finds on page 2, missing → not found, `[]` sizes → invalid; unknown mode → OFF; agenda ≤ 4 pages. Store: persistence, bad storage → empty, another service resets, session end clears.
- `BookingPage.integration.test.tsx` (fake datasources, `MemoryRouter`, clock 2026-12-01): gate states; disabled pet + reason; no compatible pet; gate ON 2+/1/0 and OFF/failure; Continuar focuses the missing group; auto-paging over empty pages (GET count); conflict hidden + "Sem horários"; agenda failure = no filter; load more + error; `PROFESSIONAL_NOT_FOUND` → step 1 + notice; reload `passo=horario` keeps a valid slot, stale slot → notice, empty draft → step 1; browser back; announcements; "Cadastrar outro pet" round trip.
- Shared components: radio semantics, arrows, disabled chip. Narrow viewport: CSS-module checks (base top bar + ActionBar + `minmax` grids; 768 hides the top bar; 1024 aside 380 px + ActionBar hidden) and the SiteLayout focused class.

## Risks
- The pets move touches ~24 files (imports): isolate it.
- Lookup = ≥ 1 extra GET (WC-004's cache belongs to another module); stores with > 200 services fail.
- Guard + auto-paging can loop on pending data: settle first, cap the pages. Follow the WC-003/004/006 code if names differ.

## Assumptions
- A1: Module `src/modules/appointments` (WC-007/017 join it); professionals stay in it (single consumer).
- A2: The task's "store" persists in `sessionStorage` (per tab, ids/labels only), so reload rebuilds.
- A3: The pet grid is `auto-fill` (1 column at 320, up to 4) instead of a fixed 2–4.
- A4: The first available day is auto-selected; a slot never is. Manhã/Tarde/Noite periods.
- A5: No month arrows (pages + "Mostrar mais dias"); design copy without an API is dropped; the banner keeps "Horários de Brasília."
- A6: h1 "Para quem é o agendamento?" / "Escolha o dia e o horário"; subtitles "<Loja> · <Serviço>" / "<Pet> · <Serviço> com <Profissional> · <duração>".
- A7: Close (X) without confirmation. The web helper derives −03:00 via `Intl` (no hard-coded offset).

## Blocking questions
