---
name: ctx-feature-auth-session
description: Sessão e conta do cliente no web-client (WC-001) — Entrar, Criar conta (202 + login automático), Confirmar e-mail (código, reenvio 60 s), AfterSignInRedirect, refresh token, abas (storage + Web Locks), useMeQuery, Sair. Base de sessão herdada do dashboard (WEB-002).
---

# Conta e sessão (web-client)

Origem da sessão: dashboard `../web` (WEB-002, `docs/arquitetura.md` § Sessão). Telas e textos: mobile `../mobile/src/modules/auth/`. Layout: `ctx-feature-layout-theme`.

## Comportamento
- Sem sessão: `/entrar` e `/criar-conta`; qualquer outra URL vai para `/entrar`. Com sessão: rotas do `SiteLayout`; `*` (inclusive `/entrar`) passa pelo `AfterSignInRedirect`.
- `AfterSignInRedirect` decide **uma vez ao montar** (`useState` lendo o store): pedido de confirmação pendente → `/confirmar-email` com `state.codeJustSent`; senão `/`. Decidir a cada render causava corrida (limpar o pedido re-renderiza antes de a rota trocar).
- Criar conta: `POST /users` → `requestPrompt()` → login. Falha do login → `clear()` e `navigate('/entrar', { state: { email, notice } })`; o login lê o estado, preenche o e-mail e foca a senha.
- Confirmar e-mail (área logada): e-mail do `GET /me`; `codeJustSent` lido uma vez do estado de navegação; sucesso invalida `meKeys.all` e mostra "E-mail confirmado."; já confirmado → só o sucesso.
- Reenvio: `useResendCountdown` por horário (não por ticks), anúncio em `role="status"` quando libera; 429 usa `retryAfterSeconds`.
- Sair: `ConfirmDialog` no `SiteLayout` → `useSignOutMutation().mutate(null)`.

## Arquivos
- `src/modules/auth/` (controllers `use-{login,register,code,verify-email}-form`, `use-resend-countdown`; `service/{auth-validation,register-form-mapper,countdown}`; `data/`; `presentation/components/{AuthCard,PasswordField,LoginForm,RegisterForm,CodeForm}`, `pages/{Login,Register,VerifyEmail}Page`).
- `src/navigation/{RootRouter,PublicRoutes,PrivateRoutes,AfterSignInRedirect,paths}.tsx`, `src/store/use-email-verification-prompt-store.ts`.
- Sessão (igual ao dashboard): `src/data/repository/session-repository.ts`, `src/store/use-session-store.ts`, `src/data/datasource/{session-lock,token-storage,http-client,session-bridge}.ts`.
- Testes: `src/test/navigation/RootRouter{,.integration}.test.tsx` (login, cadastro → confirmar e-mail, outra aba), `src/test/modules/auth/`.

## Regras
- Mutations com senha ou código: `gcTime: 0` + `reset()` no `finally`. E-mail aparado; senha nunca.
- Sem porteiro: `toUser` não lê `store`; `SessionEndReason` = só `expired`; o http-client não trata 403.
- Locks não são reentrantes (ver dashboard `ctx-feature-auth-session` § Decisões); Web Locks `petapp.session`.

## Pendências
- Esqueci a senha (código + nova senha), troca de e-mail, endereço no cadastro: `tasks/BACKLOG.md`.
- Voltar para a página de origem depois de entrar (ex.: link de loja) depende da decisão "explorar público".
- `errorReporter.setUser(me.id)` ainda não é chamado.
