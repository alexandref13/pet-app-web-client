---
name: ctx-feature-booking-appointments
description: Agendamento e Agenda do web-client (WC-005, WC-017, WC-007) — agendar em 3 passos (/lojas/:storeId/agendar?servico=&passo=), rascunho em sessionStorage (use-booking-draft-store), disponibilidade, POST de agendamento, página de confirmado, Agenda (Próximos | Anteriores), detalhe e cancelar, cache de listas (appointments-list-cache), PET_SCHEDULE_CONFLICT, SLOT_UNAVAILABLE. Use em tasks de agendamento, agenda, cancelamento ou que leem agendamentos.
---

# Agendamento e Agenda (web-client)

Referência de comportamento: mobile `ctx-feature-appointments`. API: `../backend/docs/api/appointments.md`. Checklist de pendências antes de agendar: `ctx-feature-account`.

## Fluxo de agendar (WC-005) — `src/modules/appointments/`
- Rota `paths.booking` atrás de `RequireAccount` + gate do checklist (WC-006); passo na URL (`passo=horario|confirmar`; ausente = 1: pet e profissional), montagem de URL só por `bookingStepPath` (`src/navigation/paths.ts`).
- Estado do fluxo em `controllers/use-booking-flow.ts`; passos em `use-booking-{pet,date,confirm}-step.ts`. Precedência: retomada > rascunho do mesmo serviço > vazio; a guarda só reconcilia depois de pets/profissionais/serviço resolvidos (erro em pets conta como resolvido e volta ao passo 1).
- Rascunho: `src/store/use-booking-draft-store.ts`, sessionStorage `petapp.booking-draft` (`{ v: 1, ownerId, draft }`, fail-closed, ids por `isUuid`).
- É do usuário do `/me` (`claimOwner`, em `src/app/use-clear-cache-on-session-end.ts`) e é limpo no fim da sessão e no boot sem sessão; outro usuário → reduzido a loja + serviço.
- Layout focado < 768 logado na rota (`useMatch(paths.booking)` + `.focused` em `SiteLayout.tsx`): esconde header e tab bar; `ActionBar` fica no rodapé (`margin-top: auto` + sticky). `ActionBar` (< 1024) e aside (≥ 1024) são exclusivos só por CSS: no jsdom há 2 "Continuar" (`getAllByRole(...)[0]`).
- Pet incompatível com o porte do serviço fica desabilitado com motivo; sem nenhum → "Nenhum pet compatível". Horários em "Horários de Brasília".
- Compartilhados novos: `ChoiceChip`, `DayPicker`, `SlotGrid`, `Stepper`, `ActionBar`, `Button.trailingIcon`, `shared/utils/uuid.ts`.
- Disponibilidade/profissionais/serviço: `modules/appointments/data/queries/{use-availability-infinite-query,use-service-professionals-query,use-booking-service-query}.ts`, `availabilityKeys`.

## Confirmar (WC-017)
- Sem Idempotency-Key (só pedidos); rede de segurança = 409 `PET_SCHEDULE_CONFLICT` no retry + "Confira em Agenda" após erro de rede (`service/pet-schedule-conflict.ts`, `confirm-error.ts`).
- Fluxo que sai depois de uma mutation: `onCreated` primeiro no `onSuccess` → `flow.leave()` (`isLeaving` desliga guarda, reconcile e queries de disponibilidade/agenda do pet) ANTES das invalidações — `use-create-appointment-mutation.ts`.
- Rascunho resetado no unmount, ou na hora se já desmontou (`isMountedRef`). Achado só no navegador: sem isso o 201 voltava ao passo 2 com "Algumas escolhas mudaram".
- Trava de envio vive na tela inteira: só o sucesso mantém; todo erro solta, inclusive os que navegam. Testar o 2º envio depois de cada erro que muda de passo.
- `ApiError.rawDetails` + `getApiErrorRawDetails` (validar a forma); `TextAreaField.counter` (anúncio por limiar 50/10/0); `Button.labelSuffix`; `clearErrors` no onChange.
- `/agenda/:id/confirmado` (`BookingConfirmedPage`): 0 requisições vindo do fluxo (`setQueryData(detail)` + `FRESHNESS.live`), 1 GET na recarga, foco no h1, aba Agenda ativa.

## Agenda e detalhe (WC-007)
- `/agenda` (Próximos | `?aba=anteriores`; inválido → replace para `/agenda`; `SegmentedNav`), "Mostrar mais agendamentos" (20 por vez), `/agenda/:id` com cancelar (só SCHEDULED futuro; sheet < 768, diálogo ≥ 768; foco inicial no Voltar; Esc bloqueado com pedido em voo).
- Foco ao fechar o `Dialog` = ref que a página preenche ANTES de fechar (o `Dialog` copia props para refs num efeito pós-cleanup do `isOpen`) — `AppointmentDetailPage.tsx`. 🟢 `cancelNotFound` sobrevive à troca de `:appointmentId` (usar `key` se surgir link detalhe→detalhe).
- Dados em `src/data/`: `queries/appointments-keys.ts` (`list(scope)`/`detail(id)`/agenda do pet), `models/appointment.ts` (`toAppointment` fail-closed, status desconhecido → `UNKNOWN`), `use-appointments-infinite-query.ts` (`APPOINTMENTS_PAGE_SIZE = 20`), `use-appointment-query.ts`.
- `appointments-list-cache.ts`: `findInFreshAppointmentLists` (só chaves `list(scope)` exatas, success, não invalidadas e frescas; `listSeed` não serve para infinitas) e `removeFromFreshUpcomingList` (baixa `totalItems` em todas as páginas; usado ao cancelar).
- Rótulos compartilhados: `statusLabel`/`statusTone`/`appointmentShortDateLabel`/`appointmentTimeLabel` (`shared/utils/{appointment-labels,civil-date-labels}.ts`).

## Pendências abertas
- 🟢 Título do documento fica "Agendar" nos 3 passos; região viva já montada com "Carregando horários" pode não ser anunciada; sem "Voltar" de 768 a 1023 nos passos 2/3 (conforme spec); `openDraft` grava no store dentro de inicializador de `useState`.
- Follow-up proposto: o agendamento pede os serviços de novo com `size=50` logo após o perfil carregar `size=20` (1 GET extra).

## Histórico
- WC-005 (2026-12-19): agendamento em 3 passos, rascunho, layout focado.
- WC-007 (2026-12-19): Agenda, detalhe, cancelar, listas infinitas.
- WC-017 (2026-12-19): confirmar, `isLeaving`, página de confirmado.
