# Fila de aprendizados (PENDENTES)
Cada task anexa um bloco `## <ID> · AAAA-MM-DD · <status>` com uma linha por fato (`[impl]`/`[qa]`, com caminho). A `/curadoria` consolida nas `ctx-*` e esvazia a fila, deixando só o que não deu para confirmar.

## WC-015 · 2026-12-19 · APPROVED (1 round)
- [impl] `OtpField` (6 caixas) é o campo de código a reusar em WC-002/WC-010; valor string com espaço para caixa vazia no meio; `onComplete` só na transição incompleto→completo — `src/shared/components/OtpField/otp-slots.ts`
- [impl] `useCodeForm` devolve `codeField` e `submit(event?)` (sem evento = auto-envio pela mesma trava); `reValidateMode: 'onSubmit'` + `clearErrors` ao editar — `src/modules/auth/controllers/use-code-form.ts`
- [impl] RHF 7.92: `field.ref` do `useController` guarda só `elm.focus`; expor `{ focus }` por `useImperativeHandle` basta para `setFocus`/`setError({ shouldFocus })` — `src/modules/auth/controllers/use-code-form.ts`
- [impl] Sem plugins ESLint react/jsx-a11y: não usar comentários `eslint-disable` de `react/*`/`jsx-a11y/*` — `eslint.config.js`
- [impl] O atalho `font:` zera o `tabular-nums` do global.css; repetir depois do `font:` — `src/shared/components/OtpField/OtpField.module.css`
- [orq] `legend` de fieldset flex fica fora do `gap`: espaço até o conteúdo vem de `margin-block-end` (o anel de foco encostava no texto) — `src/shared/components/OtpField/OtpField.module.css`
