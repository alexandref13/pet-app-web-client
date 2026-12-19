# Fila de aprendizados (PENDENTES)
Cada task anexa um bloco `## <ID> · AAAA-MM-DD · <status>` com uma linha por fato (`[impl]`/`[qa]`, com caminho). A `/curadoria` consolida nas `ctx-*` e esvazia a fila, deixando só o que não deu para confirmar.

## WC-015 · 2026-12-19 · APPROVED (1 round)
- [impl] `OtpField` (6 caixas) é o campo de código a reusar em WC-002/WC-010; valor string com espaço para caixa vazia no meio; `onComplete` só na transição incompleto→completo — `src/shared/components/OtpField/otp-slots.ts`
- [impl] `useCodeForm` devolve `codeField` e `submit(event?)` (sem evento = auto-envio pela mesma trava); `reValidateMode: 'onSubmit'` + `clearErrors` ao editar — `src/modules/auth/controllers/use-code-form.ts`
- [impl] RHF 7.92: `field.ref` do `useController` guarda só `elm.focus`; expor `{ focus }` por `useImperativeHandle` basta para `setFocus`/`setError({ shouldFocus })` — `src/modules/auth/controllers/use-code-form.ts`
- [impl] Sem plugins ESLint react/jsx-a11y: não usar comentários `eslint-disable` de `react/*`/`jsx-a11y/*` — `eslint.config.js`
- [impl] O atalho `font:` zera o `tabular-nums` do global.css; repetir depois do `font:` — `src/shared/components/OtpField/OtpField.module.css`
- [orq] `legend` de fieldset flex fica fora do `gap`: espaço até o conteúdo vem de `margin-block-end` (o anel de foco encostava no texto) — `src/shared/components/OtpField/OtpField.module.css`

## WC-002 · 2026-12-19 · APPROVED (1 round)
- [impl] `PasswordResetFlow` (rota pai de `/esqueci-senha*`) guarda `reset_token`/`expiresAt` só em estado React e passa pelo Outlet context; navegação leva só `{ email, notice }` — `src/modules/auth/controllers/use-password-reset-flow.ts`
- [impl] 422 só em `reset_token` = recomeçar, via `hasApiErrorField(error, field)` — `src/shared/helpers/has-api-error-code.ts`
- [impl] Mutations com e-mail/código/senha: `gcTime: 0` + `reset()` no `finally`; teste `expectNoSecretsInMutationCache(client)` — `src/test/support/mutation-cache.ts`
- [impl] Passo 3 decide "sem grant → passo 1" uma vez ao montar, senão o `clearGrant()` do sucesso dispara o aviso de recomeço — `src/modules/auth/controllers/use-new-password-form.ts`
- [impl] Sonda de location em teste com `<p data-testid>`, não `<output>` (papel implícito `status` quebra `getByRole('status')`) — `src/test/support/location-probe.tsx`
- [impl] Contador do OTP com fake timers precisa de `await act(() => vi.advanceTimersByTimeAsync(…))` — `src/test/modules/auth/controllers/use-reset-code-form.test.tsx`
- [qa] 🟢 Voltar do passo 3 ao 1 mantém o grant em memória (Avançar reabre o passo 3 por até 10 min); candidato a `clearGrant()` ao montar o passo 1 — `src/modules/auth/controllers/use-new-password-form.ts`
