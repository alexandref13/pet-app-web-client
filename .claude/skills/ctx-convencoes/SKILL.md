---
name: ctx-convencoes
description: Convenções do Pet App Web-client — arquivos de referência, formulário RHF, controller use<Module>, query/mutation (gcTime 0 com segredo), cache (FRESHNESS, restartInFlight, listSeed), onde mora o dado compartilhado (src/data), rotas lazy, foco, Dialog, orçamento de requisições, serviços externos, tokens CSS, fixtures. Carregue ao implementar ou revisar código web.
---

# Convenções (prática observada)

Regras em `docs/padrao-de-codigo.md` e `docs/arquitetura.md`. Erros do QA em `ctx-convencoes-qa`. Desenho de referência: `../mobile/.claude/skills/ctx-convencoes`.

## Referências
- Página `modules/pets/presentation/pages/PetListPage` e `modules/home/.../HomePage` (`Page` define `h1` e `document.title`).
- Form `modules/auth/presentation/components/LoginForm` + `controllers/use-login-form.ts` (RHF, `useRef` anti duplo submit, `applyApiFieldErrors` → `setFocus`).
- CRUD: `modules/pets` (`controllers/use-{pets,pet-form,delete-pet}.ts`, `data/queries/use-{create,update,delete}-pet-mutation.ts`, `PetForm`). Módulos e donos de cada tema: `INDEX.md`.
- Compartilhados `src/shared/components/*` (Button, ButtonLink, TextField, SelectField, Dialog, ConfirmDialog, PhotoField, OtpField, SegmentedField, StatusBadge, EmptyState, ErrorState, Pagination, Avatar, StoreCard…), `shared/helpers/*`, `shared/utils/*`, `shared/validation/*`.
- Dado usado por 2+ módulos mora em `src/data/{datasource,repository,dtos,models,queries}` (me, pets, lojas, agendamentos, requisitos, imagens).
- HTTP/sessão `src/data/datasource/{http-client,api-error,public-routes}.ts`; rotas `src/navigation/{RootRouter,paths}`; tema `src/shared/theme/tokens.css`. Sem porteiro (toda conta é cliente).
- Testes em `src/test/` espelhando `src/`: página `PetListPage.test.tsx` (controller com `vi.mock`), controller `use-login-form.test.tsx`, integração `BookingPage.integration.test.tsx` (só datasources falsos), `src/test/navigation/RootRouter{,.integration}.test.tsx`.
- Fixtures `src/test/support/`: `createTestClient`, `session.ts` (`seedMe`, `customerMeDto`, `customerUser`, `unverifiedUser`), `pets|stores|appointments|account|images.ts`, `location-probe.tsx`, `mutation-cache.ts`, `request-budget.tsx`.
- `vi.mock('@/data/repository/me-repository')` também mocka `toUser` e zera `customerUser`: use `vi.spyOn(meRepository, 'get')`.

## Componentes e controllers
- `export function X`, props `XProps`, CSS Module; `Button` com `type="button"`; `isLoading` desabilita e perde o foco; "ocupado mas focável" = `aria-busy` + `aria-disabled` (o `Button` respeita `aria-busy` vindo de fora).
- Componentes não importam `controllers/` nem `paths` (link por prop); tipos de view em `service/`; mensagens afirmadas em teste = constantes exportadas.
- Controller checa erro só por `shared/helpers/{has-api-error-code,is-client-api-error}` (`hasApiErrorCode`/`Status`/`Field`), nunca `@/data/datasource` (também em `data/queries`; o ESLint não pega: `grep` vazio). 422 só em `reset_token` = recomeçar (`hasApiErrorField`).
- PUT de substituição total: mapper escreve todas as chaves; campo do form = camelCase do `field` do backend.
- Ordem do `catch`: imagem recusada → 422 (whitelist, resto em `general`) → não encontrado → geral.
- Foto (`shared/helpers/is-rejected-image-error.ts`): `IMAGE_REJECTED` 422 → `isRejectedImageError` + `getRejectedImageMessage`, sem "tentar de novo".
- `IMAGE_MODERATION_UNAVAILABLE` 503 → `isImageCheckUnavailableError`, mensagem no campo e MANTÉM o rascunho. 🟡 ramos sem teste fora do formulário de pet (a confirmar).
- Controle não nativo: `useController` + `useImperativeHandle({ focus })`; em teste `field.onChange` dentro de `act`. Não montar `handleSubmit(...)` no render se o callback toca refs (regra `react-hooks/refs`): montar no handler.
- Mapper falha fechado (`INVALID_RESPONSE`, corpo não objeto; status desconhecido → `UNKNOWN`); rota que revoga sessões usa mapper fail-closed antes do `startSession`; URL que vira `href` só `http(s)`; imagem por `toImageUrl`.
- Módulos não se importam: peça de 2º uso sobe para `src/shared`; dado de outro módulo sobe para `src/data`.
- Rotas lazy: reexport por módulo (`*-pages.ts`) + `lazyPage` (`src/navigation/lazy-page.ts`); dentro de `RouteErrorBoundary`+`Suspense` (o layout com páginas aninhadas lazy ganha `Suspense` próprio no `Outlet`). Teste que abre rota lazy usa `findBy*`.
- Mutation com e-mail/código/senha/token: `gcTime: 0` + `reset()` no `finally`; teste `expectNoSecretsInMutationCache(client)` (`src/test/support/mutation-cache.ts`). Segredo mostrado uma vez: valor em `useState`.
- Envio: trava `useRef` só solta no erro (sucesso que navega mantém). Aviso entre páginas: `state.notice` + `useRouteNotice`.

## Cache React Query
- `staleTime` só por `FRESHNESS.<tipo>` (`data/queries/query-freshness.ts`: live 30 s, catalog/profile/identity 5 min); um dono por query, leitor por `READER_OPTIONS` (`useMeQuery({ isReader })`). Query desabilitada fica `pending`.
- Invalidar em `onSettled` com `void`, key estreita, rajada com `cancelRefetch: false`; devolver a promise do `invalidateQueries` no `onSuccess` faz o `mutateAsync` esperar o refetch.
- Escrever a resposta: `setQueryData` → `restartInFlight` (`restart-in-flight.ts`) → invalida só no erro; escrita local preserva a idade (`writeFreshPetsList`).
- Detalhe semeado: `listSeed` (`list-seed.ts`); lista infinita: `appointments-list-cache.ts`; seed + 404 = não encontrado.
- Nunca espalhar o resultado do `useQuery`; campo do RQ por getter no controller; portão lê `isFetching` da própria query.
- Teste de frescor: `createQueryClient()` + `setQueryData(..., { updatedAt })` + Date falso (nunca `seedMe` para o `/me`).

## Orçamento de requisições
- `src/test/navigation/request-inventory-{guest,signed-in}.test.tsx` + `src/test/support/{request-budget,budget-harness}.tsx`: nome do teste traz o orçamento; asserção exata (método + path + params ordenados); URL fora do orçamento → 500.
- Contraste depois de cada janela de cache (30 s live, 5 min catalog/profile). Só `Date` é falsificado (`settle()` e `waitFor` com timers reais; agendamento fixa `vi.setSystemTime`).
- Servidor falso (token `access-N`/`refresh-N`, `expireAccessToken()`, `holdStaleReplyOf(url)` = 401 velho que chega após o refresh) vive em `request-inventory-signed-in.test.tsx`.
- `request-budget.tsx` dá `requestsSince`, `mountReloaded(refreshToken, route)`, `tabs`, `findTitle`; `mountLoggedIn` dele é o do dashboard: não usar (entrar por `/entrar`).
- Token: sem renovação antecipada (só após 401 ou no boot); 401 simultâneos dividem 1 refresh (`refreshInFlight`, `session-repository.ts`). Orçamento do agendamento: `ctx-feature-booking-appointments`.

## Foco e a11y
- `ConfirmDialog` e `Dialog` (`center|drawer|sheet`, `focusAfterCloseRef`); diálogo dentro de outro = irmão; alvo de foco sobrevive (ref para `h1`/`h2`, `flushSync` antes do `.focus()`; o ref é preenchido antes de fechar).
- `Dialog` montado já aberto fechava sozinho em dev (StrictMode; `Dialog.tsx` ignora `close` se `dialog.open`); o stub do vitest não reproduz: checar no navegador.
- Salvar com campos desabilitados: `shouldFocusError: false`, foco no `finally` pós-`flushSync`; sem navegar, foco no botão de envio.
- Link externo com rótulo dentro do `<a>` + `(abre em nova aba)` visually-hidden; `<img>` com `width`/`height` de `shared/theme/image-sizes.ts`; rótulo curto responsivo: nome acessível contém o texto visível (`ButtonLink.shortLabel`).

## Serviços externos (`ctx-feature-error-monitoring`)
- Porta + noop + fachada em `src/shared/<capacidade>/`; adaptador em `src/app/adapters/`; escolha só em `src/app/services.ts`; fake com `restore()` por teste.
- Bundle: chunk lazy não importa módulo da entrada; helper só de lazy em arquivo folha; medir `dist/index.html` a cada `import` (teto 500 kB; `ctx-feature-home`).

## CSS (`ctx-feature-layout-theme`)
- Só token semântico (`tokens.css`); guardas `css-guard`, `layout-css`, `contrast`; `@media` só literais de `breakpoints.ts`.
- Texto longo com `break-word`, nunca `anywhere`; status por `StatusBadge`; `.visually-hidden` global; formulários da conta alinhados ao início da coluna.

## Exceções de camada
- `session-repository.ts` e controllers de auth usam a store; `RootRouter` importa `SplashScreen`; `service/` exporta puras ao módulo.
- Aberto: `ExploreSearchForm` (navigation) importa `modules/stores/service/explore-params`; `shared/components/ReadOnlyNote` sobrou do dashboard (a confirmar uso).
