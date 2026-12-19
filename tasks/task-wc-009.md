# WC-009 — Account: profile (with photo and phone), change password, addresses

**Type:** code · **Mode:** full · **Risk:** high (personal data, password) · **Backend:** `users.md`, `addresses.md`, `images.md`
**Mobile reference:** MOB-004/007/008/013/025 — `../mobile/src/modules/account`; rules in `../mobile/.claude/skills/ctx-feature-account/SKILL.md`. Design frame 13 "Conta".

## Scope
- `/conta`: avatar, name, e-mail with verified badge + "Verificar agora" (→ `/confirmar-email`, no auto resend), phone, birth date, default address, pet count, actions: Editar perfil, Endereços, Alterar e-mail (WC-010, hidden until then), Alterar senha, Sair. Guest → LoginPrompt.
- `/conta/perfil`: photo (`PhotoField`), name, phone (`PhoneField`, required), birth date; `PUT /me` **always with `phone`**; saving only name/date omits `photo_image_id`; remove photo sends `null`; 422 to fields (`name`, `phone`, `birthDate`); upload errors as WC-008.
- `/conta/senha`: current + new + confirm; success starts the new session (no logout); `gcTime: 0` + `reset()`.
- `/conta/enderecos` (up to 10) + `/conta/enderecos/novo` and `/:id`: ZIP lookup like the dashboard (`zip-code.ts`), UF select, "Usar como endereço padrão", "Tornar padrão", delete with confirm; `/me` refetch rules of mobile (only when the default may have changed); `ADDRESS_NOT_FOUND` → back to the list.
- `errorReporter.setUser(me.id)` on sign-in, cleared on sign-out.
- Layout ≥ 1024: account sections in a side menu or two columns per design; < 768 a single list.

## Responsiveness and accessibility (mandatory, mobile-first)
- CSS starts at the phone (320–390 px) and grows with `@media (min-width: …)` at 768 / 1024 / 1200 (`src/shared/theme/breakpoints.ts`). No layout written desktop-first.
- Check 320, 390, 768, 1024 and 1440 wide: no horizontal scroll at 320, nothing clipped by fixed widths, 200% zoom reflows (WCAG 1.4.10).
- Touch targets ≥ 44×44 px under 768; sticky bars (tab bar, action bar) respect `env(safe-area-inset-bottom)` and never hide content.
- Visual from `../design/web-client-v1` (light mode only, existing tokens and shared components). Accessibility per the `web-a11y` skill: one `h1`, labels, `aria-describedby` on errors, visible focus, keyboard order, announcements for async results.
- Tests in `src/test/` (mirroring `src/`), including at least one narrow-viewport assertion where the layout changes by width.

## Acceptance criteria
- [ ] Profile, password and addresses work with every error path (tests)
- [ ] `PUT /me` always carries `phone` (test)
- [ ] lint, typecheck, test, build green
