---
name: ctx-feature-account
description: Conta do cliente no web-client (WC-009, WC-010, WC-006) — /conta, Editar perfil e foto (PUT /me com phone), Alterar senha, Alterar e-mail (código, sessão nova), endereços (/me/addresses, AddressForm, ZipCodeField), AccountLayout, checklist de requisitos "Antes de continuar" (useAccountRequirementsChecklist, ACCOUNT_REQUIREMENTS_NOT_MET, requirements-return). Use em tasks de perfil, endereço, senha, e-mail ou que bloqueiam ação por pendência da conta.
---

# Conta e checklist de requisitos (web-client)

Referência de comportamento: mobile `ctx-feature-account` e `ctx-feature-auth-screens`. Sessão/entrar: `ctx-feature-auth-session`. Rotas e guarda: `ctx-feature-guest-mode`.

## Comportamento
- Rotas `/conta`, `/conta/{perfil,senha,email,email/codigo,enderecos,enderecos/novo,enderecos/:addressId}` (`paths.ts`), filhas de `AccountLayout` (menu lateral + `Outlet`); chunk `src/modules/account/account-pages.ts`; e-mail em `src/modules/auth/change-email-pages.ts`.
- `AccountLayout` precisa de `Suspense` próprio em volta do `Outlet` (senão o menu cai no Loading do site); link de menu sem `end` fica `aria-current` nos passos aninhados.
- `PUT /me` só em `modules/account/data/datasource/profile-datasource.ts` (tipo exige `phone`). Troca de senha inicia a nova sessão em `password-repository.ts` (tokens fora do React Query, status segue `authenticated`).
- Alterar e-mail: `/conta/email` → código (reusa `CodeForm`/`OtpField`) → `/conta/email/codigo`; `toConfirmedSessionTokens` valida o corpo antes do `startSession` (mapper fail-closed: a rota revoga as outras sessões) — `src/modules/auth/data/repository/email-change-repository.ts`.
- `onSuccess` devolve o `invalidateQueries` para o `mutateAsync` esperar o refetch do `/me` (só refaz com observer com `queryFn`; no teste montar `useMeQuery({ isReader: true })`).
- `validateCurrentPassword`/`CURRENT_PASSWORD_REQUIRED` em `src/shared/validation/person-validation.ts` (reexportados por `auth-validation.ts`), usados por Alterar senha e Alterar e-mail.
- Endereço em edição: "não encontrado" só após fetch bem-sucedido pós-montagem (`isFetchedAfterMount && !isError`); id ausente em cache antigo refaz 1× (`hasRefetchedRef`) — `controllers/use-address-form.ts`.
- Upload de foto: `POST /images` marcado por instância (WeakSet) → `isPhotoUploadLimitError` separa 429/507 do upload dos de mesmo código no `PUT` — `src/data/repository/images-repository.ts`.
- `ZipCodeField` sem `maxLength` (o navegador cortaria o colado antes da máscara; a máscara limita a 8 dígitos). Formulários da conta alinhados ao início da coluna (`presentation/components/form.module.css`).
- `setUser` do Sentry em `src/app/use-report-signed-in-user.ts` (busca `/me` 1× no login em qualquer rota).

## Checklist "Antes de continuar" (WC-006)
- Host: `useAccountRequirementsChecklist({ action: 'booking', getSelection, onContinue })` + `<AccountRequirementsDialog {...dialogProps} />` (`src/navigation/`). `gate` = checking/ready/blocked/unavailable; é vivo (pode voltar a `blocked`), então o host trava `ready` depois de atingido.
- `openFromApiError` trata o 403 `ACCOUNT_REQUIREMENTS_NOT_MET` (todas as pendências de uma vez). Dados: `useAccountRequirements(action)` (`src/data/queries/use-account-requirements.ts`): `revalidate` nunca rejeita e junta-se a GET em voo; `readMissingNow()` lê o cache após o `await`.
- Retorno só em navigation state (`src/navigation/requirements-return.ts`): clique na linha faz replace com `requirementsResume` + push `{ returnTo, resume }`.
- O destino volta com `navigate(returnTo, { replace: true, state })`; leitores fail-closed, `returnTo` por `toSafeReturnPath`; `resume: null` = só voltar (`toReturnOnlyLinkState`).
- Destinos aceitam o estado: `PetForm.cancelState`, `VerifyEmailLocationState.resume`, `ButtonLink.state`; compartilhados `RequirementRow`, `--icon-tile-size`, `Dialog.titleClassName`.
- Teste que renderiza o agendamento logado precisa de `/me` mockado (`vi.spyOn(meRepository, 'get')` + `onTestFinished(mockRestore)`) e `findBy`.

## Compartilhados nascidos aqui
- `src/shared`: `Avatar` (md/lg), `nameInitials`, `PasswordField`, validadores de pessoa/endereço, `ZipCodeField`, `AddressFields` (ver `ctx-feature-auth-session`), `sign-out-copy`, textos de rascunho de foto.
- Regra `react-hooks/refs`: não montar `handleSubmit(...)` no render se o callback toca refs — montar dentro do handler (`use-change-password-form.ts`).

## Pendências
- 🟢 Usar o mapper fail-closed também em `password-repository.ts` (QA WC-010); `ChangeEmailForm.module.css` duplica `form.module.css`.
- 🟢 CEP quebra no hífen a 320 px no endereço padrão da Conta: usar hífen inseparável ou `white-space: nowrap`.
- 🟢 Voltar do passo 3 ao 1 da recuperação de senha mantém o grant em memória (ver `ctx-feature-auth-session`).

## Histórico
- WC-006 (2026-12-19): checklist de requisitos com retorno por estado de navegação.
- WC-009 (2026-12-19): Conta (perfil, foto, senha, endereços) e compartilhados.
- WC-010 (2026-12-19): troca de e-mail com código e sessão nova (e2e real via Mailpit ok).
- WC-011 (2026-12-19): `AddressFields` compartilhado com o cadastro.
