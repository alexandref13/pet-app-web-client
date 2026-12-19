# QA — WC-007 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (`yarn vitest run` on src/test/modules/appointments, data, shared, navigation and modules/stores: 136 files, 1845 tests) · build ✅ (main chunk 467 kB, under the 500 kB ceiling; `appointments-pages` 73.5 kB lazy) · browser: pending (the orchestrator checks it)

## Acceptance criteria
- [x] Guest on `/agenda` or `/agenda/<id>`: the prompt shows with 0 requests. `RootRouter.test.tsx` mocks the datasource and the lazy chunk is behind `RequireAccount`. Both patterns are in `RETURNABLE_PATTERNS` (`return-path.test.ts`).
- [x] `/agenda`: h1, "Agendar serviço" (plus icon), `SegmentedNav` "Agendamentos" as a `nav` with links and `aria-current="page"`. I checked `SegmentedNav.tsx:21-33`, `AgendaPage.tsx:117-128` and the "trocar de aba" test. The test covers a push, Back, focus staying on the link, and the other tab's `dataUpdatedAt` unchanged. An unknown `aba` is replaced via `AgendaPage.tsx:41-43` (test "aba desconhecida").
- [x] Per-scope `useInfiniteQuery` with 20 per page, dedupe by id, "Mostrar mais agendamentos" with `aria-busy` and `aria-disabled` so focus stays. A load-more error shows an inline alert, and the same button becomes "Tentar novamente". The list stays, and the 2nd attempt is tested. Focus goes to the first new card when the button disappears.
- [x] Card: the title is the only link and is stretched over the card with `::after`. The hidden date suffix keeps the visible name first (WCAG 2.5.3). The date block is `aria-hidden`. The badge shows for every status.
- [x] Status labels: `COMPLETED` "Concluído", `UNKNOWN` "Status indisponível" (neutral), cancelled by customer/store/unknown. `appointment-labels.ts:11-30`. The Agenda test covers COMPLETED, unknown and a past SCHEDULED under "Anteriores". The client never moves items between tabs.
- [x] States: Loading, ErrorState with retry, a failed refetch keeping the list, and an empty state per tab with "Explorar lojas". The always-mounted `role="status"` announces loading, then the count, then "Mais agendamentos carregados".
- [x] Detail: h1 with a fallback, badge, breadcrumb to the right tab (`appointmentTab`), highlight card, and `dl` rows in the order Serviço, Loja (link), Pet, Profissional (optional), Duração, Valor, Sua observação (last, `pre-line`).
- [x] Detail data: a fresh seed gives 0 requests. A stale seed does a GET. A bad id makes no request and shows not found. A seed plus 404 shows not found and invalidates `lists()` once. Another error shows ErrorState. A saved (non-seed) detail with a later 404 keeps showing the appointment.
- [x] "Cancelar agendamento" only when `isCancellable` (SCHEDULED and `startsAt > now`, strict, as in the API). It is hidden for COMPLETED, CANCELLED, UNKNOWN and a past SCHEDULED. The sheet has h2, description via `aria-describedby`, and initial focus on "Voltar". Esc and Voltar return focus to the opener.
- [x] Confirm: two activations in one tick send one POST, via `isCancellingRef` plus an "ignored" outcome. While pending the button has `aria-busy` and Esc is blocked (`isCloseBlocked`; `closeCancel` also checks the ref). On success the badge changes, the button goes away, focus goes to the h1, and the region announces "Agendamento cancelado.".
- [x] Cancel cache: matches the spec. The ordering is cancelQueries, then setQueryData, then the synchronous check and write in `removeFromFreshUpcomingList` (keeps `dataUpdatedAt`; all pages required), then invalidate `past` and `petUpcomingAll`. Otherwise it invalidates `lists()`. It always invalidates `availabilityKeys.service`. The tests are an exact-keys test plus 3 fallback cases (no list, partial list, stale list).
- [x] Cancel errors:
  - 409: the dialog closes, an alert shows the server message, the detail and `lists()` are invalidated, and focus goes to the button or the h1 (`AppointmentDetailPage.tsx:55-63`). A 2nd attempt after 409 is tested.
  - 404: not-found state with focus on the message, lists invalidated once.
  - 500 and 429: alert, button kept with focus, nothing invalidated, and the 2nd attempt succeeds.
  - The lock is released in `finally` after every outcome.
- [x] Mobile-first CSS (read, plus the layout test): one column, cards ≤ 720 px, `flex-wrap` with `min-width: 0` and `overflow-wrap`, tab links with `min-height: var(--touch-target)`, the Button is 48 px, the breadcrumb link and store link are 44 px high, the detail grid `minmax(0,1fr) 320px` only at 1024, the sheet is stacked under 768 and in a row from 768, tokens only, and `@media` only at 768/1024. *Browser: pending* for 320 px no-scroll and 200% zoom.
- [x] lint, typecheck, test and build are green.

## Declared deviations
1. List query and cache in `src/data/queries`: accepted. This follows the WC-017 convention (data in `src/data`) and WC-012 reads the same keys. The cancel mutation stays in the module because it needs `availabilityKeys`.
2. `service/agenda-copy.ts`: accepted. It is better than exporting copy from the controller, because the pages and the controller share it without a cycle.
3. Labels in shared, with `booking-formatters` re-exporting: accepted. A small inconsistency is in the suggestions.
4. Slim `Pick` and the seed on the confirmed page: accepted, no regression. `BookingConfirmedPage.test.tsx` and the create-flow tests pass. After create, `setQueryData(detail)` runs first, so the seed is never used there.
5. `Page.breadcrumb`: accepted. It is covered in `Page.test.tsx`, sits on its own line (`flex-basis: 100%`), and its `nav` label is "Trilha".
6. Loading `aria-hidden` plus a single always-mounted status: accepted. It avoids a double announcement, and `Loading` (role=status) is not the announcer.
7. Wording (empty title when empty, "1 agendamento"): accepted. It reads better than "0 agendamentos" next to an empty state.
8. Card markup: accepted, same as the spec.
9. Decorative check on the current tab: accepted. The state no longer depends on colour alone (WCAG 1.4.1), the icon is `aria-hidden`, and the link name is unchanged.
10. `isFocusLost` in shared, with StoreProfilePage using it: accepted. There is no other copy left (`grep tagName === 'MAIN'`).
11. PlaceholderPage deleted: accepted. Nothing in `src` references it. `ctx-projeto` and `ctx-feature-layout-theme` still mention it (see curadoria).

## Required fixes
None.

## Important
- 🟡 Housekeeping: the working tree has files that are not part of WC-007: `netlify.toml` and `docs/specs/WC-012-home.md` (both untracked). Do not include them in the WC-007 commit (stage by path).

## Suggestions
- 🟢 `src/data/queries/appointments-list-cache.ts:63`: `removeFromFreshUpcomingList` keeps the old `totalItems` in the last page. Coming back to Próximos within 30 s, the count announced by `appointmentsCountLabel(totalItems)` is one too high. Decrement `totalItems` on the page you rewrite. The row list is correct.
- 🟢 `src/modules/appointments/service/appointment-formatters.ts:27`: it imports `formatWeekdayShort` from `booking-formatters` while the other date helpers come straight from `shared/utils/civil-date-labels`. Import all of them from shared and keep the re-export only for the booking steps.
- 🟢 `AppointmentDetailPage`: `cancelNotFound` (state in `use-appointment-detail.ts`) survives a change of `:appointmentId` while the component stays mounted. Today only `/agenda` links lead between details, so it is not reachable. If a detail-to-detail link is ever added, use `key={appointmentId}`.

## Browser checks still pending (for the orchestrator)
- 320 px and 200% zoom: no horizontal scroll on `/agenda`, `/agenda?aba=anteriores` and the detail. The badge wraps under a long title.
- Keyboard only: Tab to the tab links, Enter keeps focus on the link, Back returns to the other tab. In the cancel dialog, Voltar has initial focus and Esc returns focus to the opener. The `::after` focus ring surrounds the whole card.
- 767 versus 768: bottom sheet versus centred dialog. At 1024 and above the Cancelar column is 320 px, and below it Cancelar is full width and not sticky.
- A real 409 (cancel in another tab), then focus on the h1 after the refetch.

## Learnings for context
- Detail page: the 409 flow relies on a parent effect on `canCancel` (`couldCancelRef` plus `isFocusLost`) to move focus to the h1 after the button disappears. The page sets `focusAfterCloseRef` to the button anyway, and `Dialog` falls back to the opener when it is disconnected. — `src/modules/appointments/presentation/pages/AppointmentDetailPage/AppointmentDetailPage.tsx`
- The agenda list cache is the only valid seed source for the detail: only the exact `list(scope)` keys that are success, idle, not invalidated and younger than `FRESHNESS.live`. `petUpcoming` is never a source, and `listSeed` is not used because the infinite query has `pages`, not `items`. — `src/data/queries/appointments-list-cache.ts`
- `SegmentedNav` (nav with links, `aria-current`, decorative check) is the shared pattern for URL-backed tabs, and `SegmentedField` stays for form radios. The page owns the URL (`parseAgendaTab` plus a canonical `replace` effect). — `src/shared/components/SegmentedNav/SegmentedNav.tsx`, `src/modules/appointments/service/agenda-tabs.ts`
- `Page` has a `breadcrumb` prop (a `nav` on its own line above the h1). `PlaceholderPage` no longer exists, so `ctx-projeto` and `ctx-feature-layout-theme` need an update. — `src/shared/components/Page/Page.tsx`
- The shared labels (`statusLabel`, `statusTone`, `appointmentShortDateLabel`) and the civil date labels now live in `src/shared/utils` and are re-exported by `booking-formatters`, ready for the WC-012 Início. — `src/shared/utils/appointment-labels.ts`, `src/shared/utils/civil-date-labels.ts`
