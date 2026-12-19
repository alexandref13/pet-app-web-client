# QA — WC-013 (round 1)

**VERDICT:** APPROVED

**Checks:** lint ✅ · types ✅ · tests ✅ (full suite 219 files / 2617 tests; the two touched files 25 tests, run 3 times, 3/3 green) · build ✅ · browser n/a (tests only)

Mode: quick; source of truth is `tasks/task-wc-013.md`. Only `src/test/navigation/request-inventory-guest.test.tsx` and `src/test/navigation/request-inventory-signed-in.test.tsx` are modified, and no app code changed. `netlify.toml` is untracked and unrelated (see Important).

## Acceptance criteria
- [x] Budgets enforced — every test name states its budget; assertions are exact `METHOD path?sorted-params` lists (`toEqual`), so extra, missing or repeated calls fail. Verified by reading both files and the harness.
- [x] Scope coverage — boot with and without session (guest.test.tsx:94-165, signed-in.test.tsx:152-200), guest Explorar and search (guest.test.tsx:168-205), sign-in → Início (signed-in.test.tsx:240), Pets/Agenda twice (signed-in.test.tsx:260-320), store profile reopen (guest.test.tsx:221-262), 3-parallel-401 expiry (signed-in.test.tsx:204), booking steps (signed-in.test.tsx:324), sign-out (signed-in.test.tsx:355).
- [x] lint, typecheck, test, build green — run by QA.

## Required fixes
None.

## Important
- 🟡 `src/test/navigation/request-inventory-signed-in.test.tsx:204` — the 3-parallel-401 test cannot catch removal of the interceptor's "already renewed" check (`src/data/datasource/http-client.ts:72`), as the implementer admitted. The three 401s all land while the single-flight refresh is still in flight, so they share it either way. → Add one test where a 401 for a stale token arrives after the refresh has finished (a delayed reply for one GET, e.g. via an async `Reply`). It must expect 1 `POST /auth/refresh` and one repeat with `access-2`. Without it, that branch has no protection.
- 🟡 `src/test/navigation/request-inventory-signed-in.test.tsx:125-129` — `mountReloadedAt` duplicates `mountReloaded` in `src/test/support/request-budget.tsx` (the harness one is hard-wired to `/`). → Give `mountReloaded(refreshToken, route = '/')` an optional route and delete the local copy. `findTitle`/`tabs` are also defined identically in both test files; move them to the harness if a third consumer appears.
- 🟡 `netlify.toml` (untracked) is not part of WC-013. → Keep it out of the WC-013 commit (commit only the two test files and the report).

## Suggestions
- 🟢 Contrast tests exist for catalog (5 min, guest.test.tsx:249) and live (31 s Agenda, signed-in.test.tsx:290) and `/me` is exercised at 6 min (signed-in.test.tsx:204). There is no contrast for `FRESHNESS.profile`/`identity` (Pets after 5 min). Within-window tests do catch `profile` = 0 (Pets reopened at 25 s). I could not mutate app code (read-only QA), so `identity` = 0 is unverified. A "Pets after 5 min: 1 call" contrast would close this.
- 🟢 `settle()` is a real 40 ms sleep. A late extra request could slip past the "nothing more" assertions. It can only hide a regression, never produce a false failure, and 3/3 runs were stable. Accept it.
- 🟢 The boundary (exactly 30 s / 5 min) is not pinned; the 29 s and 31 s probes are enough.

## Review notes (judgement asked by the caller)
- Real failure on regressions: assertions are not vacuous. Lists are compared with `toEqual`. The `[undefined]` Authorization checks are on a list of known length. The guest `from` is asserted equal to 1. Unmatched URLs return 500, so any off-budget call also surfaces as an error. The rotating fake server checks the bearer against the latest token, and the 401 test also asserts which token each request carried before and after the refresh.
- Fake timers: `vi.useFakeTimers({ toFake: ['Date'] })` fakes only `Date`. React Query staleness reads `Date.now`, while `setTimeout`/`waitFor`/`userEvent` stay real. That avoids the usual deadlock. `afterEach` restores real timers. The signed-in file fakes in `beforeEach`; the guest file only in the tests that need it. Both are consistent.
- Order dependence: `resetSession`, `resetBudget`, `installAdapter` and a fresh `createQueryClient()` run per test, so there is no shared cache. Parallel GETs are compared as a multiset (`expectCalls`) after the exact first call, so mount order is not made a contract.
- Determinism: the booking test pins the clock with `vi.setSystemTime(BOOKING_NOW)` (fake Date) before rendering. `AVAILABILITY` is `from=2026-12-01&to=2026-12-15` and the slots sit on 2026-12-05, both derived from the fixed clock. It does not depend on the real date and is restored in `afterEach`. Three runs of the two files passed 25/25 each time.
- Duplication with the harness: the tests reuse `installAdapter/mark/since/settle/setNow/mountReloaded`. The only duplication is the item under Important.

## The three budgeted behaviours
1. Booking always refetches `GET /me` (`revalidate()` without `unlessUpdatedAfter`): fine as documented. It is the WC-006 account gate, and `FRESHNESS.identity` says the server is the guard. The cost is one GET per booking entry, and the test comment states why. Follow-up not needed. If one is ever wanted, add `unlessUpdatedAfter` only if the gate may trust a recent read, and then update this budget.
2. Booking refetches services with size=50 after the profile loaded size=20: a follow-up worth proposing (low priority). It is one extra GET per booking that ignores the 5-min catalog window and the data already in cache. Options: align both on one size or one query key, or seed the booking list from the profile page. The test names it, so changing it will update the budget on purpose.
3. The 30 s Agenda window: fine as documented. It is `FRESHNESS.live`, the createQueryClient default. The tests pin it at 29 s (0 calls) and 31 s (1 call), and the Início comment says it is the shortest window.

## Learnings for context
- `FRESHNESS.live` (30 s, createQueryClient default) is the shortest window, so it limits every "0 extra calls" tab flow; catalog, profile and identity are 5 min. — `src/data/queries/query-freshness.ts`, `src/app/query-client.ts:34`
- The request budget tests use `toFake: ['Date']` only; real timers drive `settle()`/`waitFor`. Pin time with `setNow()` or `vi.setSystemTime`. — `src/test/support/request-budget.tsx`, `src/test/navigation/request-inventory-signed-in.test.tsx:171`
- The booking flow's budget is `GET /me` + services (size 50) + professionals + pets, then availability + the pet agenda, then 0 at the review step. Services size 50 is separate from the profile's size 20. — `src/test/navigation/request-inventory-signed-in.test.tsx:324`
- The fake server in the signed-in budget test rotates access/refresh tokens (`access-N`, `refresh-N`) and answers 401 to `/me*` with a stale token. Use `expireAccessToken()` to simulate expiry. — `src/test/navigation/request-inventory-signed-in.test.tsx:95`
- Gap: the interceptor's "already renewed" branch (`http-client.ts:72`) is not covered by any budget test; it needs a 401 that arrives after the refresh completes. — `src/data/datasource/http-client.ts:72`
