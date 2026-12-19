---
name: ctx-stack
description: Stack real do Pet App Web — React 19, Vite 8, TS 6, Axios, React Query 5, Zustand, RHF, React Router 8, Vitest 5 + jsdom + RTL; versões e pegadinhas (proxy /api, jsdom sem dialog/locks/matchMedia, RHF, fuso, React Query, service worker, Rolldown). Use ao planejar, testar ou adicionar dependência.
---

# Stack (web)

Regras: `docs/arquitetura.md` § Stack, `docs/padrao-de-codigo.md`. Herdado do mobile: `../mobile/.claude/skills/ctx-stack/SKILL.md`. `dls-*`, `movapp-*`, `rn-accessibility` não se aplicam; use `web-code-review` e `web-a11y`.

| Lib | Versão |
|---|---|
| react · react-dom | 19.3.1 |
| vite · plugin-react | 8.3.8 · 6.3.0 |
| typescript (strict, verbatimModuleSyntax) | 6.0.3 |
| axios · react-query · zustand · react-hook-form | 1.21.1 · 5.108.4 · 5.1.0 · 7.92.0 |
| react-router (pacote único) | 8.5.3 |
| vitest · jsdom · RTL · user-event · jest-dom | 5.1.2 · 31.0.1 · 16.3.3 · 14.6.13 · 8.0.0 |
| eslint · typescript-eslint · react-hooks | 10.15.0 · 8.74.0 · 7.1.1 |
| @sentry/react · vite-plugin (exatas; só no adaptador) | 11.19.0 |
| @fontsource-variable/inter (dev, exata) | 5.3.0 |

**Não escolhido (só por spec):** tabela/grid, gráficos, date picker (nativo + `Intl`), toasts, i18n, E2E, máscaras (à mão). Ícones: SVG locais (`shared/components/Icon`).

## Ambiente e build
- **Proxy:** sem CORS no backend → navegador chama `/api`, Vite repassa; sem backend dá 502. Só `VITE_*` chega ao código; `DEV_BACKEND_URL` só no `vite.config.ts`.
- **TS 6:** tipo junto com valor → `type` inline (TS1484). **Nunca `/// <reference types="node" />` sob `src/`**; módulo do Node em teste = `src/test/support/node-fs.d.ts`.
- **Vitest:** `vi.importActual` é assíncrono; `clearMocks` não esvazia filas de `mockResolvedValueOnce`; não use `mockReset` em datasource automockado.
- Vitest troca todo CSS por `''` (token em teste = `readFileSync`); jsdom não aplica CSS (ler o `.module.css`); `composes … from` só o build resolve; afirme papel/atributo, não classe.
- Rejeição não tratada reprova a suíte. Teste de rotas: `renderWithProviders(ui, { route })`. `createTestClient()` não tem `staleTime` nem `onError` global → frescor e 403→refetch do `/me` só com `createQueryClient()`.
- **Bundle:** medir pelo `dist/index.html`. Rolldown tira da entrada módulo compartilhado com chunk lazy e cria chunk pré-carregado → helper/ícone só de lazy em arquivo folha. Sem React Compiler no build: `useWatch` re-renderiza tudo.
- `?raw` de `public/sw.js` + `new Function('self', src)(fakeSelf)` testa o service worker sem navegador.
- ESLint: `no-restricted-properties` só casa `a.b` (aninhado/`?.` pede `no-restricted-syntax`); `no-restricted-imports` ignora `import()`; `react-refresh/only-export-components` vale em `src/test/support/*.tsx`.
- Sem plugins react/jsx-a11y: não usar `eslint-disable` de `react/*`/`jsx-a11y/*` (`eslint.config.js`).
- CSS: o atalho `font:` zera o `tabular-nums` do global (repetir depois); `legend` de fieldset flex fica fora do `gap` (usar `margin-block-end`).
- React Compiler: sem `setState` em efeito (ajustar na renderização); `handleSubmit` dentro do handler; ref criado no componente e passado ao hook.

## jsdom não tem
- `dialog.showModal/close`, `URL.createObjectURL` (stubs em `vitest.setup.ts`). Esc: `fireEvent(dialog, new Event('cancel', { cancelable: true }))`; `cancel`/`close` de dialog aninhado sobem pela árvore do React (o filho do teste precisa de `onCancel`/`onClose`).
- `navigator.locks`, `isSecureContext`, `PushManager`, `Notification`, `navigator.permissions`, `matchMedia` (`installMatchMedia`), `caches` (`createFakeCacheStorage`): `Object.defineProperty` + `Reflect.deleteProperty` no `afterEach`. Áudio: `FakeAudio` injetado.
- `<output>` tem papel `status` (sonda de teste = `<p data-testid>`). Fake timers: contador exige `await act(() => vi.advanceTimersByTimeAsync(…))`. `user.dblClick` não prova trava de duplo envio (2 `fireEvent.submit` no mesmo `act`).
- `<input type="email">` apara espaços e ignora `maxLength` no jsdom. `dom-accessibility-api` apara espaço no fim de `.visually-hidden`: espaço fora do span. `ErrorEvent` em `window` vira erro não tratado.
- `type="time"/"date"`: use `fireEvent.change`. `userEvent.upload` respeita `accept` (`applyAccept: false`).

## Dados, React Query e RHF
- **Intl decimal:** `format('123.45')` exige `ES2023.Intl` + cast `` as `${number}` ``; nunca `format(cents / 100)`. Saída tem U+00A0 após "R$".
- **Fuso:** `Intl.DateTimeFormat` com `timeZone: 'America/Sao_Paulo'`, `hourCycle: 'h23'`; nunca `getHours()`/`new Date(y,m,d)`. Relógio falso: `vi.useFakeTimers({ toFake: ['Date'] })`. Debounce: `shouldAdvanceTime: true`.
- **Lookup por string externa:** `Object.hasOwn`/`Map`/`array.some`. **Upload:** `postForm('/images', form, { timeout })`.
- Web Locks não são reentrantes; evento `storage` só nas outras abas. Mutation `gcTime: 0` sai do cache de forma assíncrona após `reset()`.
- **RQ:** `keepPreviousData` → `isPlaceholderData && rows.length === 0` = carregando; refetch que falha mantém `data`; `setQueryData` notifica assíncrono (`waitFor`).
- Fetch que resolve na hora cai num só lote (teste de renders pede ≥ 20 ms). Foco = só `visibilitychange`.
- **staleTime:** query sem dado é sempre velha (até `Infinity`); só `'static'` pula foco/reconexão/invalidação. `invalidateQueries` com `cancelRefetch: true` refaz a cada chamada.
- **Escritas:** `setQueryData` sem `updatedAt` renova a idade da key inteira; sem invalidação não há proteção do GET em voo (`restartInFlight`); structural sharing → `toEqual`; `setQueriesData` não passa a key.
- **Seed:** `initialData` + `initialDataUpdatedAt`. Spread/rest do `useQuery` desliga o tracked props (getter no controller o mantém); ler o `isFetching` da própria query.
- `removeQueries` com observador `enabled` recria a query → desligar `enabled` antes. `onSettled` que devolve a promise prende a mutation. `useNavigate` muda a cada rota → `useEffectEvent`.
- **RHF:** controle não nativo = `useController` + `useImperativeHandle({ focus })`; `field.onChange` devolve promise (`act(() => { onChange(v); })`).
- **RHF lista:** um `useFieldArray` plano + `validate(v, values)`/`deps`, `insert(..., { focusName })`, `shouldFocusError: false`.
- **RHF 7.92 valida campo registrado mesmo desmontado** (`shouldUnregister` false): grupo opcional pede validador condicional (`validateWhenHasAddress`, `auth-validation.ts`; WC-011).
- **RHF foco:** campo `disabled` ao salvar perde o foco → focar no `finally` após `flushSync`; `maxLength` corta colagem antes da máscara. `field.ref` do `useController` guarda só `elm.focus`: `useImperativeHandle({ focus })` basta para `setFocus`/`setError({ shouldFocus })`.
- `reValidateMode: 'onSubmit'` + `clearErrors` ao editar evita erro piscando em campo de código (`use-code-form.ts`).
- `let x = null as T | null` em callbacks; constante de módulo em vez de `prop ?? []`; guarda `useRef` após sucesso; região viva monta vazia e preenche depois; Safari não foca botão no clique; `role="switch"` fora de `getAllByRole('checkbox')`.

## Navegador e service worker
- Chrome no duplo Esc fecha o `<dialog>` sem `cancel` (`Dialog.tsx` trata `close`). `overflow-wrap: anywhere` em célula encolhe a coluna (use `break-word` + `min-width`). `.visually-hidden` absoluto escapa de contêiner rolável sem `position: relative`.
- `lazy()` que rejeita derruba a raiz sem boundary (React 19). `onUncaughtError` em teste: renderizar fora do `act`.
- **Push API:** `requestPermission` como primeiro `await` do clique. **Autoplay:** `play()` rejeita sem ativação → tocar no clique. Cache API só em contexto seguro.
- **Service worker:** `waitUntil` dentro do `respondWith` grava; imagem de outra origem = resposta opaca (só `200`, por isso `toImageUrl`); `url.search` esconde `?` vazio.
- **Sentry 11:** sem `sendDefaultPii` (`dataCollection`); `integrations` como função (`ctx-feature-error-monitoring`).
- Inter latin sem `zero`/`ss02`; contraste lê só `#rrggbb`. Estado de módulo em chunk lazy: `vi.resetModules` + import dinâmico.
