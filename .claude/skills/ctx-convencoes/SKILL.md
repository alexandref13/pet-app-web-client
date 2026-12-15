---
name: ctx-convencoes
description: Convenções do Pet App Web-client (mesmas do dashboard) — arquivos de referência, formulário RHF, controller use<Module>, query/mutation, cache (FRESHNESS, restartInFlight, listSeed), permissão/403, foco, Dialog, serviços externos, tokens CSS, fixtures. Carregue ao implementar ou revisar código web.
---

# Convenções (prática observada)

Regras em `docs/padrao-de-codigo.md` e `docs/arquitetura.md`. Erros do QA em `ctx-convencoes-qa`. Desenho de referência: `../mobile/.claude/skills/ctx-convencoes`.

## Referências
- Página `src/modules/welcome/presentation/pages/WelcomePage/WelcomePage.tsx` (`Page` define `h1` e `document.title`); form `modules/auth/presentation/pages/LoginPage/components/LoginForm` + `controllers/use-login-form.ts` (RHF, `useRef` anti duplo submit, `applyApiFieldErrors` → `setFocus`).
- CRUD: `modules/products` (`ProductListPage`, `use-product-list.ts`, `use-product-form.ts`, `data/queries/use-{create,update,delete}-product-mutation.ts`); `services` é cópia (conferir com `diff` de `sed`).
- Compartilhados `src/shared/components/*` (Button, TextField, SelectField, ConfirmDialog, Dialog, PhotoField, StatusBadge, EmptyState, ErrorState), `shared/helpers/*`, `shared/utils/*` (`money`, `search-params`, `location-state`, `sao-paulo-time`).
- Dados de 2+ módulos em `src/data/{queries,repository}` (`use-me-query.ts`, `me-repository.ts`); sem porteiro (toda conta é cliente); HTTP/sessão `src/data/datasource/{http-client,api-error,public-routes}.ts`, `session-repository.ts`; rotas `src/navigation/{RootRouter,PrivateRoutes,paths}.tsx`; tema `src/shared/theme/tokens.css`.
- Testes em `src/test/` espelhando `src/`: página `.../WelcomePage.test.tsx` (controller com `vi.mock`), controller `use-welcome.test.tsx`, navegação `src/test/navigation/RootRouter.test.tsx`, integração `RootRouter.integration.test.tsx` e `ProductListPage.integration.test.tsx` (só datasources falsos), HTTP `http-client.test.ts`.
- Fixtures `src/test/support/`: `createTestClient`, `session.ts` (`seedMe`, `customerMeDto`, `customerUser`, `unverifiedUser`), `images.ts`, `request-budget.tsx`, `node-fs.d.ts`; clientes de teste já semeiam o `/me` de um cliente. `vi.mock('@/data/repository/me-repository')` também mocka `toUser` e zera `customerUser`: use `vi.spyOn(meRepository, 'get')`.

## Componentes e controllers
- `export function X`, props `XProps`, CSS Module; `Button` com `type="button"`, `isLoading` → `aria-busy`, `aria-disabled` quando precisa manter foco.
- Componentes não importam `controllers/` nem `paths` (link por prop); tipos de view em `service/`; mensagens afirmadas em teste = constantes exportadas.
- Controller checa erro só por `shared/helpers/{has-api-error-code,permission-denied,is-client-api-error}`, nunca `@/data/datasource` (também em `data/queries`; o ESLint não pega: `grep` vazio).
- PUT de substituição total: mapper escreve todas as chaves; campo do form = camelCase do `field` do backend; 422 de lista com índice pede mapper do módulo (`schedule-api-errors.ts`).
- Ordem do `catch`: 403 de permissão → imagem recusada → 422 (whitelist, resto em `general`) → não encontrado → geral.
- Foto (API-035, `shared/helpers/is-rejected-image-error.ts`): `IMAGE_REJECTED` 422 → `isRejectedImageError` + `getRejectedImageMessage`, sem "tentar de novo"; `IMAGE_MODERATION_UNAVAILABLE` 503 → `isImageCheckUnavailableError`, mensagem no campo da foto e MANTÉM o rascunho. Os 4 controllers com foto usam os dois; códigos em `data/datasource/api-error.ts`.
- 🟡 Só `use-product-form.test` cobre IMAGE_REJECTED/503; os mesmos ramos em service/store-profile/professional (copiados) não têm teste.
- Controle não nativo: `useController` + `useImperativeHandle({ focus })`; em teste `field.onChange` dentro de `act`.
- Mapper falha fechado (`INVALID_RESPONSE`, corpo não objeto); enum que cresce aceita desconhecido ("Outro"); URL que vira `href` só `http(s)`; imagem por `toImageUrl` (`image-url.ts`).
- Módulos não se importam: peça de 2º uso sobe para `src/shared`; dado de outro módulo = datasource próprio no consumidor.
- Rotas lazy: reexport por módulo (`agenda-pages.ts`) + `lazyPage`; dentro de `RouteErrorBoundary`+`Suspense`; `lazy()` fora do boundary leva `.catch()`.

## Permissão (`ctx-feature-store-team`)
- Papel só por `toStoreAccess` (`data/models/store-access.ts`); `useStoreAccess()` ou `usePermissionWhileMounted`; `use-<módulo>-permission.ts` por módulo; `.tsx` nunca lê `role`.
- Sem permissão: esconder a ação + `ReadOnlyNote`; rota de escrita renderiza `NoPermissionState` ou o filho com query/form (sem permissão, sem requisição).
- 403 de permissão não invalida listas; `/me` refeito só em `createQueryClient()`. Segredo mostrado uma vez: mutation `gcTime: 0` + `reset()`, valor em `useState`.

## Cache React Query (`ctx-projeto` § Padrões globais)
- `staleTime` só por `FRESHNESS.<tipo>` (`data/queries/query-freshness.ts`); um dono por query, leitor por `READER_OPTIONS` (`useMeQuery({ isReader })`).
- Invalidar em `onSettled` com `void`, key estreita, rajada com `cancelRefetch: false`.
- Escrever a resposta: `setQueryData` → `restartInFlight` (`data/queries/restart-in-flight.ts`) → invalida só no erro; escrita parcial mantém a idade (`keepListAge` em `team-cache.ts`).
- Detalhe semeado: `listSeed` (`list-seed.ts`); seed + 404 = não encontrado (`isSeedOnly`); uma função de invalidação por fonte (`invalidateServiceLists`).
- Nunca espalhar o resultado do `useQuery`; campo do RQ por getter no controller; portão lê `isFetching` da própria query.
- Teste de frescor: `createQueryClient()` + `setQueryData(..., { updatedAt })` + Date falso (nunca `seedMe` para o `/me`); "antes" numa cópia `git archive main`.
- Orçamentos de requisições em `src/test/navigation/`: harness `request-budget.tsx` + `budget-harness.tsx` (do dashboard; nenhum orçamento escrito ainda no web-client).

## Foco e a11y
- `ConfirmDialog` e `Dialog` (`center|drawer`, `focusAfterCloseRef`); diálogo dentro de outro = irmão; alvo de foco sobrevive (último item excluído, opener que some): ref para `h1`/`h2`, `flushSync` antes do `.focus()`.
- `Dialog` montado já aberto fechava sozinho em dev (StrictMode: close()+showModal(), `close` nativo assíncrono chega depois); `Dialog.tsx` ignora `close` se `dialog.open`. O stub de `<dialog>` do vitest não reproduz: fluxo que abre diálogo logo após outro exige checagem no navegador.
- Salvar com campos desabilitados: `shouldFocusError: false`, foco no `finally` pós-`flushSync`; sem navegar, foco no botão de envio.
- Link externo com rótulo dentro do `<a>` + `(abre em nova aba)` visually-hidden; `<img>` com `width`/`height` de `shared/theme/image-sizes.ts`.

## Serviços externos (`ctx-feature-error-monitoring`)
- Porta + noop + fachada em `src/shared/<capacidade>/`; adaptador em `src/app/adapters/`; escolha só em `src/app/services.ts`; limite no ESLint; fake com `restore()` por teste.
- Bundle: chunk lazy não importa módulo da entrada (react-router, FormAlert); helper só de lazy em arquivo folha; um `import()` por módulo; medir `dist/index.html` a cada `import` (teto 500 kB).

## CSS (`ctx-feature-layout-theme`)
- Só token semântico claro e escuro (`tokens.css`); guardas `css-guard`, `layout-css`, `contrast`; `@media` só literais de `breakpoints.ts`.
- Texto longo com `break-word`, nunca `anywhere`; status por `StatusBadge`; `.visually-hidden` global.

## Exceções de camada
- `session-repository.ts` e controllers de auth usam a store; `RootRouter` importa `SplashScreen`; `service/` exporta puras ao módulo.
- Pendente (decisão humana): `WeekdaysField.tsx` importa valores de `@/data/models/weekday` (alternativa: `toggleWeekday` em `service/service-form.ts`).
- A confirmar: escritas parciais de notas/etiquetas do pet ainda sem `updatedAt`.
