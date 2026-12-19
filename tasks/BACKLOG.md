# Web-client backlog

Order = suggested priority. Each item becomes `tasks/task-wc-<NNN>.md` when it starts. Behaviour reference: the mobile module in parentheses (`../mobile/src/modules/...`); code reference: the dashboard (`../web`). Scope of v1 = booking only (same as Mobile v1).

## Decisions needed before starting
- ~~**D1 · Public pages**~~ — **decided 2026-12-19:** same guest mode as the app (MOB-033) → WC-016.
- ~~**D2 · Design**~~ — **done by WC-014** (2026-12-15): `../design/web-client-v1` applied, light mode only (tokens, Inter type scale, header/tab bar/footer, Entrar, Criar conta, Confirmar e-mail, Início, placeholders). Dark mode is a later task.
- **D3 · Hosting / CORS / refresh token** (same open points as the dashboard).
- ~~**D4 · Git**~~ — done 2026-12-15 (github.com/alexandref13/pet-app-web-client, one commit per task).

## Tasks
**Design note (all tasks):** build every screen and new component from `../design/web-client-v1` (README layout rules, `base.css`, `screens-*.html`), **light mode only**, **mobile-first** (320/390 → 768 / 1024 / 1200), with the existing tokens and shared components. Every task file carries the same "Responsiveness and accessibility" block.

**D1 resolved (2026-12-19):** follow the app's guest mode (MOB-033): Início, Explorar and store pages public; sign-in asked only for account actions → WC-016.

### Run order (round of 2026-12-19, one task at a time on `feat/wc-<n>-<slug>`)
| # | ID | Title | Mobile reference | Mode |
|---|---|---|---|---|
| 1 | WC-015 | OTP input with one box per digit | auth CodeForm | quick |
| 2 | WC-002 | Password reset (e-mail → code → new password) | MOB-006 | full · high |
| 3 | WC-016 | Guest mode: public Home/Explore/store, LoginPrompt | MOB-033 | full · high |
| 4 | WC-008 | My pets: list, detail, create/edit/delete with photo | MOB-005/007/008/026/032 | full |
| 5 | WC-009 | Account: profile + photo + phone, change password, addresses | MOB-004/008/013/025 | full · high |
| 6 | WC-010 | Change e-mail (code) | MOB-009 | full · high |
| 7 | WC-003 | Explore: stores with services, filters in the URL | MOB-011/027 | full |
| 8 | WC-004 | Store profile: contacts + services (sizes) | MOB-017/030 | full |
| 9 | WC-006 | Requirements checklist before booking | MOB-014/025 | full |
| 10 | WC-005 | Booking 1–2: pet + professional → date + time | MOB-012/018/021/030 | full |
| 11 | WC-017 | Booking 3: confirm + note → confirmed | MOB-012/018/021/022/030 | full |
| 12 | WC-007 | Agenda: list, detail, cancel, "Concluído" | MOB-012/028/031 | full |
| 13 | WC-012 | Home: next appointment, pets, showcase | home | full |
| 14 | WC-011 | Optional address on sign-up | MOB-003/016 | quick |
| 15 | WC-013 | Request budget tests | dashboard | quick |

## Mobile parity map (curated 2026-12-19 from `../mobile/tasks` and `../mobile/.claude/skills/ctx-feature-*`)
| Mobile feature | MOB | Web-client |
|---|---|---|
| Sign in, sign up with phone, confirm e-mail, prompt after sign-up | 003/006/013/029 | done (WC-001, WC-014); OTP boxes WC-015 |
| Password reset | 006 | WC-002 |
| Guest mode | 033 | WC-016 |
| Pets CRUD, photos, photo rejection messages, cache | 005/007/008/026/032 | WC-008 |
| Profile, photo, phone, password, addresses | 004/007/008/013/025 | WC-009 |
| Change e-mail | 009 | WC-010 |
| Store list, store profile, contacts | 011/017/027 | WC-003, WC-004 |
| Requirements checklist (all at once) | 014/025 | WC-006 |
| Booking: pet, professional, date/time, pet conflict, sizes, note, errors | 012/018/021/022/030 | WC-005, WC-017 |
| Agenda, cancel, "Concluído" | 012/028/031 | WC-007 |
| Home | 007/033/034 | WC-012 |
| Address on sign-up | 003/016 | WC-011 |
| Products, cart, checkout, orders | 010/011/015/016 | **later** (out of v1, as the design) |
| Push notifications and reminder settings | 019 | **later** (web push removed in WC-001; needs a decision) |
| Crash reporting | 020 | done with Sentry (WC-001) |
| Image cache, performance reviews | 023–028 | rules folded into each task (cache policies) |

### Later
Products, cart, orders, notifications/reminders, dark mode.
