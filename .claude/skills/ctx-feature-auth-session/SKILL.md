---
name: ctx-feature-auth-session
description: Sessão e autenticação do cliente no web-client (WC-001, WC-002, WC-011, WC-015) — Entrar, Criar conta (202 + login automático, endereço opcional), Confirmar e-mail, Esqueci a senha em 3 passos (PasswordResetFlow, reset_token), OtpField/useCodeForm (código em 6 caixas), AfterSignInRedirect, refresh token, abas (storage + Web Locks), useMeQuery, Sair. Base de sessão herdada do dashboard (WEB-002).
---

# Sessão e autenticação (web-client)

Origem da sessão: dashboard `../web` (WEB-002, `docs/arquitetura.md` § Sessão). Telas e textos: mobile `../mobile/src/modules/auth/`. Rotas, guardas e visitante: `ctx-feature-guest-mode`. Layout: `ctx-feature-layout-theme`.

## Comportamento
- Só de visitante (`GuestOnly`): `/entrar`, `/criar-conta`, `/esqueci-senha`, `/esqueci-senha/codigo`, `/esqueci-senha/nova-senha`; com sessão renderizam `AfterSignInRedirect`.
- `AfterSignInRedirect` decide **uma vez ao montar** (`useState` lendo o store): pedido pendente → `/confirmar-email` com `state.codeJustSent`; senão a origem validada (`from`); senão `/` (decidir a cada render causava corrida).
- Criar conta: `POST /users` → `requestPrompt()` → login. Falha do login → `clear()` e `navigate('/entrar', { state: { email, notice } })`; o login lê o estado, preenche o e-mail e foca a senha. Página lazy (`register-pages.ts`).
- Endereço opcional (WC-011): `hasAddress` desligada envia `address: null`, guarda o digitado e limpa erros (`clearErrors('address')`); 422 em `address.*` vai para os campos — `controllers/use-register-form.ts`.
- Campos registrados validam mesmo desmontados: `validateWhenHasAddress` (`service/auth-validation.ts`). `AddressFields` é compartilhado com a Conta (7 campos na ordem do mobile, UF select, 2 colunas ≥ 768).
- Confirmar e-mail (logado): e-mail do `GET /me`; `codeJustSent` lido uma vez; sucesso invalida `meKeys.all` e mostra "E-mail confirmado."; já confirmado → só o sucesso. Reenvio: `useResendCountdown` por horário, `role="status"` ao liberar; 429 usa `retryAfterSeconds`.
- Código em 6 caixas (WC-015): `OtpField` (`src/shared/components/OtpField/`; valor string com espaço para caixa vazia no meio; `onComplete` só na transição incompleto→completo), usado por Confirmar e-mail, recuperar senha e trocar e-mail.
- `useCodeForm` devolve `codeField` e `submit(event?)` (sem evento = auto-envio, mesma trava); `reValidateMode: 'onSubmit'` + `clearErrors` ao editar — `controllers/use-code-form.ts`.
- Recuperar senha (WC-002): `PasswordResetFlow` (rota pai) guarda `reset_token`/`expiresAt` só em estado React (Outlet context); navegação leva só `{ email, notice }` — `controllers/use-password-reset-flow.ts`.
- 422 só em `reset_token` = recomeçar (`hasApiErrorField`). O passo 3 decide "sem grant → passo 1" uma vez ao montar (senão o `clearGrant()` do sucesso dispara o aviso).
- Sair: `SignOutAction` (`ConfirmDialog`) no cabeçalho → `useSignOutMutation().mutate(null)`; Sentry `setUser` em `src/app/use-report-signed-in-user.ts`.

## Arquivos
- `src/modules/auth/controllers/use-{login,register,code,verify-email,forgot-password,reset-code,new-password}-form.ts`, `use-password-reset-flow.ts`, `use-resend-countdown.ts`.
- `src/modules/auth/`: `service/{auth-validation,register-form-mapper,register-texts,countdown}`; `data/{datasource,repository,queries}` (`auth-api-*`, `use-*-mutation`); `presentation/{components,pages}` (`AuthCard`, `LoginForm`, `RegisterForm`, `CodeForm`…).
- `src/navigation/{RootRouter,GuestOnly,AfterSignInRedirect}`, `src/store/use-email-verification-prompt-store.ts`.
- Sessão (igual ao dashboard): `src/data/repository/session-repository.ts` (`refreshInFlight`), `src/store/use-session-store.ts`, `src/data/datasource/{session-lock,token-storage,http-client,session-bridge}.ts`.
- Testes: `src/test/navigation/RootRouter{,.integration}.test.tsx`, `src/test/modules/auth/`; contador com fake timers pede `await act(() => vi.advanceTimersByTimeAsync(…))`.

## Regras
- Mutations com senha ou código: `gcTime: 0` + `reset()` no `finally`; teste `expectNoSecretsInMutationCache`. E-mail aparado; senha nunca.
- Sem porteiro: `toUser` não lê `store`; `SessionEndReason` = só `expired`; o http-client não trata 403.
- Locks não são reentrantes; Web Locks `petapp.session`.

## Pendências
- 🟢 Voltar do passo 3 ao 1 da recuperação mantém o grant em memória (reabre o passo 3 por até 10 min); candidato a `clearGrant()` ao montar o passo 1 (`use-new-password-form.ts`).
- 🟢 Carregando de rotas de visitante sem h1; `AddressFields` sem teste próprio.
- Pendência de decisão: refresh token no `localStorage` × cookie `httpOnly` (`ctx-projeto`).

## Histórico
- WC-001 (2026-12-03): entrar, criar conta, confirmar e-mail, sessão herdada.
- WC-015 (2026-12-19): `OtpField` e `useCodeForm`.
- WC-002 (2026-12-19): recuperar senha em 3 passos.
- WC-016 (2026-12-19): GuestOnly no lugar de PublicRoutes; origem validada.
- WC-011 (2026-12-19): endereço opcional no cadastro, página lazy.
