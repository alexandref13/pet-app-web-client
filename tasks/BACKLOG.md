# Web-client backlog

Order = suggested priority. Each item becomes `tasks/task-wc-<NNN>.md` when it starts. Behaviour reference: the mobile module in parentheses (`../mobile/src/modules/...`); code reference: the dashboard (`../web`). Scope of v1 = booking only (same as Mobile v1).

## Decisions needed before starting
- **D1 · Public pages:** can Explore and Store profile be opened without signing in (sign-in asked only when booking)? Changes `PublicRoutes`, the redirect after sign-in and SEO.
- **D2 · Design:** when the Figma validation ends, apply `../design/web-client-v1` (tokens values, header/tab bar/footer, BottomSheet → Dialog ≥ 768). Can run as its own task (WC-D) at any point.
- **D3 · Hosting / CORS / refresh token** (same open points as the dashboard).
- **D4 · Git:** `git init` in `web-client/` (or a monorepo decision).

## Tasks
| ID | Title | Mobile reference | Notes |
|---|---|---|---|
| WC-002 | Password reset (request code → code → new password) | `auth` ForgotPassword, ResetCode, NewPassword | `useCodeForm` is ready; reset token only in navigation state |
| WC-003 | Explore: store list and service filter (`/explorar?servico=`) | `stores` StoreList, ServiceStoreList; `services` | filters in the URL; depends on D1 |
| WC-004 | Store profile (`/lojas/:slug`) with services | `stores` StoreProfile | public route `GET /stores/{id}`; slug × id to confirm in the API |
| WC-005 | Booking flow (pet + professional → date + time → confirm → confirmed) | `appointments` Booking*, `pets` PetPicker | same routes and 3 steps at every width; requirements checklist (WC-006) |
| WC-006 | Account requirements checklist before booking | `account` AccountRequirements | show everything at once (`ACCOUNT_REQUIREMENTS_NOT_MET`) |
| WC-007 | Agenda: my appointments + detail + cancel | `appointments` MyAppointments, AppointmentDetail | |
| WC-008 | My pets: list, detail, create/edit with photo | `pets` PetList, PetDetail, PetForm | `PhotoField` and `saveWithPhoto` already here |
| WC-009 | Account: profile, change password, addresses | `account` Account, EditProfile, ChangePassword, Addresses, AddressForm | also `errorReporter.setUser(me.id)` |
| WC-010 | Change e-mail (code) | `auth` ChangeEmail, ChangeEmailCode | |
| WC-011 | Address on sign-up (optional toggle) | `auth` RegisterForm/AddressFields | ZIP code lookup like the dashboard |
| WC-012 | Home: upcoming appointment + store showcase | `home` | after WC-003 and WC-007 |
| WC-013 | Request budget tests (boot, sign-in → home) | dashboard `*RequestBudget.integration.test.tsx` | harness already copied |
| later | Products, cart, orders, notifications | `products`, `cart`, `orders`, `notifications` | out of v1 |
