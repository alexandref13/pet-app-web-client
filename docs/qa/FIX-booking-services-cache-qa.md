# FIX booking-services-cache: QA

**Verdict: APPROVED** (round 1). Orchestrator results taken as given: lint, typecheck, test (2632) and build are green.

## Findings

1. 🟢 Mapping is equivalent to `toBookingService`.
   - `acceptedSizes`: both DTO parsers use the same rule (null or absent means all sizes, empty or non-list is invalid, unknown sizes are dropped, result sorted). `toStoreService` throws on invalid input, so a bad item never reaches the cache.
   - type, name, price and duration are copied unchanged, with the same positive-integer validation.
   - `storeId` comes from the route instead of `dto.store.id`. They are the same store.
   - `storeName` comes from the profile detail instead of `service.store.name`. It could differ only if the store was renamed inside the 5 min window. This is harmless.
   - `imageUrl` is dropped, and `BookingService` has no such field.
2. 🟢 React Query semantics are correct.
   - `initialData` as a function runs only when the query is created, so a booking query already in cache wins over the seed.
   - `enabled=false` returns undefined and seeds nothing.
   - `initialDataUpdatedAt` is the older of the two timestamps, and `staleTime` (catalog, 5 min) counts from it. The seed therefore turns stale exactly when the older source would.
   - When there is no seed, `initialDataUpdatedAt` is ignored because data is undefined.
   - Minor race: the lookup runs twice. If the 5 min boundary falls between the two calls, `initialData` is set but `initialDataUpdatedAt` is undefined. React Query then uses `Date.now()`, and the seed looks fresh for another 5 min. The window is a few ms and the data is only ~5 min old, so it is not blocking. If you want to remove it, compute the lookup once, for example with a `useMemo` or a ref, or call it from inside `initialData` only.
3. 🟢 Layering is fine. `src/data/queries/store-catalog-cache.ts` imports only from `@/data/*`. The appointments module imports `src/data` and not the other way round.
4. 🟡 `netlify.toml` is untracked and unrelated to this fix. Keep it out of this commit.
5. 🟡 Test gaps (non-blocking):
   - No test shows a booking query already in cache beating the seed.
   - No test checks the seed against `toBookingService`. The hook test lists the fields by hand. A parity test would catch drift: build one DTO, run both mappers, and compare, ignoring `imageUrl`.
6. 🟢 The budget tests would catch a regression.
   - Removing the seed makes the main test fail, because `BOOKING_SERVICES` would appear.
   - The two contrast tests (deep link, more than 5 min) prove the fallback still issues the size=50 lookup.
   - The unit tests cover:
     - a service on any page;
     - the age of the older entry;
     - a different store;
     - missing detail or missing list;
     - an expired entry on either side;
     - an invalidated entry on either side.

## Acceptance
- No extra `GET /stores/{id}/services?size=50` after the profile: met.
- Fallback when the cache is missing or old: met.
- The size rule is untouched (the orchestrator confirmed Thor stays blocked).
