# WC-001 — Web-client bootstrap (done, 2026-12-03)

## Goal
Start the customer web site (`web-client/`) with the dashboard's code base (`../web`) and the mobile app's screens and rules (`../mobile`), **without** applying the Figma design yet (`../design/web-client-v1` is still being validated).

## Done
- Copied the dashboard and removed everything merchant-only: MerchantGate, `/merchant` 403 handling, web push, booking alerts and sounds, service worker, sidebar/drawer layout, merchant modules (products, services, agenda, store profile, team, welcome) and their tests, fixtures, tokens and icons.
- Dev server on port 5174 (5173 is the dashboard); Sentry project/release `pet-app-web-client`; title "Pet App".
- Public API routes = the mobile list (stores, store profile, services, availability, professionals, images).
- `/me` model without `store`, with `phone`; session end reason only `expired`.
- Routes: `/entrar`, `/criar-conta` (public); `/`, `/confirmar-email`, `/explorar`, `/agenda`, `/pets`, `/conta` (signed in). Explore/Agenda/Pets/Account are placeholders.
- `SiteLayout` (mobile-first): header with brand, links ≥ 768, theme and sign-out; bottom tab bar < 768 with the mobile's 5 tabs.
- Auth ported from mobile: sign in (prefill + notice when coming back from sign-up), sign up (POST /users 202 + automatic sign-in, generic notices), confirm e-mail (6-digit code, resend with 60 s cooldown, Retry-After on 429).
- Home placeholder: greeting + "confirm your e-mail" shortcut.
- Docs, CLAUDE.md and ctx-* skills rewritten for the customer site.

## Not done (see BACKLOG.md)
Design, password reset, e-mail change, address on sign-up, every booking module, git repository.
