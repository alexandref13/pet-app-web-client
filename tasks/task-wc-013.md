# WC-013 — Request budget tests (boot, sign-in, main pages)

**Type:** tests · **Mode:** quick (`--rapido`) · **Risk:** normal · **Backend:** none
**Reference:** dashboard `../web/src/test/**/*RequestBudget.integration.test.tsx` (harness already copied here).

## Scope
- Integration tests counting HTTP calls for: boot with/without session, guest Explorar, sign-in → Início, open Pets/Agenda twice within the cache window (0 extra calls), store profile reopen.
- Record the budgets in the test names; fail on regressions.

## Acceptance criteria
- [ ] Budgets enforced; lint, typecheck, test, build green
