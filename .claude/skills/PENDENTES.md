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

## WC-016 · 2026-12-19 · APPROVED (1 round, QA opus)
- [impl] Árvore única de rotas: `GuestOnly` (entrar, criar conta, `/esqueci-senha*`) renderiza `AfterSignInRedirect` no lugar; `RequireAccount` troca o conteúdo da página pelo `LoginPrompt`; `PublicRoutes`/`PrivateRoutes` não existem mais — `src/navigation/RootRouter.tsx`
- [impl] Visitante = `unauthenticated`; `httpClient` rejeita localmente rota protegida com `SESSION_REQUIRED` quando a ponte expõe `hasSession` (sem refresh/retry) — `src/data/datasource/http-client.ts`
- [impl] Caminho de volta só em navigation state, validado por `toSafeReturnPath` + `RETURNABLE_PATTERNS` (match exato); páginas novas (WC-003/004/008…) precisam entrar na lista — `src/navigation/return-path.ts`
- [impl] Ação de conta: `useAccountGate` + `<LoginPromptDialog {...dialogProps} />`; `Dialog variant="sheet"` = sheet < 768 com safe-area, centralizado ≥ 768; `Dialog.descriptionId` liga `aria-describedby` — `src/navigation/use-account-gate.ts`, `src/shared/components/Dialog/Dialog.module.css`
- [impl] `useGoHomeOnSessionEnd` guarda `navigate` em ref (muda a cada rota) e só reage quando o status sai de `authenticated` — `src/navigation/use-go-home-on-session-end.ts`
- [impl] Query desabilitada fica `pending`: carregando = `isAuthenticated && me.isPending` — `src/modules/home/controllers/use-home.ts`
- [impl] jsdom: `<header>` do `Page` também tem papel `banner` (usar o 1º); o stub de `<dialog>` não converte Esc em `cancel` (disparar `new Event('cancel', { cancelable: true })`) — `src/test/navigation/`
- [qa] 🟢 Sessão expirada no boot fora de `/` deixa o motivo no store e o aviso aparece depois em Início/Entrar — `src/navigation/use-go-home-on-session-end.ts`
- [orq] Navegador (backend local): sair → Início visitante com foco em "Entrar", 0 requisições depois do logout; Pets visitante → prompt → Entrar → volta para `/pets`; cabeçalho ok em 320/768/1024

## WC-008 · 2026-12-19 · APPROVED (2 rounds)
- [impl] Páginas de pets lazy (`lazy-page.ts`, chunk próprio); testes de rota com páginas lazy usam `findBy*`, e teste de sessão que renderiza `/pets` precisa mockar `pets-datasource` — `src/navigation/lazy-page.ts`, `src/test/navigation/RootRouter.test.tsx`
- [impl] `useRouteNotice()` lê `location.state.notice` uma vez, limpa o histórico com replace e mostra em `role="status"` já montado após 100 ms — `src/navigation/use-route-notice.ts`
- [impl] `writeFreshPetsList` preserva `dataUpdatedAt` (escrita local não estende frescor); `FRESHNESS.profile` = 5 min — `src/modules/pets/data/queries/pets-list-cache.ts`, `src/data/queries/query-freshness.ts`
- [impl] `SegmentedField` compartilhado (radios nativos, quebra de linha, alvos 44 px, marcado = visto + laranja claro); user-event 14 move a seleção com setas no jsdom — `src/shared/components/SegmentedField/`
- [impl] `ButtonLink` com `icon`, `shortLabel` e `shortLabelSuffix` (rótulo curto < 768 com sufixo oculto, para o nome acessível conter o texto visível — WCAG 2.5.3) — `src/shared/components/ButtonLink/ButtonLink.tsx`
- [qa] Erros `PET_NOT_FOUND`/`PET_HAS_APPOINTMENTS` adicionados em `api-error.ts`/`has-api-error-code.ts`; a lista vem array cru e o repositório embrulha em `{ items }` para o `listSeed` — `src/modules/pets/data/repository/pets-repository.ts`
- [orq] Navegador (backend local, 320/1280): criar pet → lista com aviso; detalhe a 320 empilha avatar e tiles sem cortar palavra; grade com card "Cadastrar outro pet" ≥ 1200. Medir nome acessível pelo `aria-label`, não pelo texto (falso alarme "TThor")

## WC-009 · 2026-12-19 · APPROVED (2 rounds, QA opus)
- [impl] `PUT /me` só em `modules/account/data/datasource/profile-datasource.ts`, tipo exige `phone`; troca de senha inicia a nova sessão no `password-repository.ts` (tokens nunca no React Query, status segue `authenticated`)
- [impl] Peças comuns a pets e conta foram para `src/shared`: `Avatar` (md/lg, `--avatar-lg-size`), `nameInitials`, textos de rascunho de foto, `PasswordField`, validadores de pessoa/endereço, `ZipCodeField`, `sign-out-copy` — `src/shared/`
- [impl] Erros do upload `POST /images` são marcados por instância (WeakSet) para separar 429/507 do upload do mesmo código no `PUT`: `isPhotoUploadLimitError` — `src/data/repository/images-repository.ts`
- [impl] Layout com páginas lazy aninhadas precisa de `Suspense` próprio em volta do `Outlet` (senão o menu lateral cai no Loading do site) — `src/modules/account/presentation/pages/AccountLayout/AccountLayout.tsx`
- [impl] `ZipCodeField` sem `maxLength`: o navegador corta o colado ("01.310-100") antes da máscara; a máscara limita a 8 dígitos — `src/shared/components/ZipCodeField/ZipCodeField.tsx`
- [impl] Regra `react-hooks/refs` barra `handleSubmit(...)` montado no render cujo callback toca refs: montar dentro do handler — `src/modules/account/controllers/use-change-password-form.ts`
- [qa] "Não encontrado" em edição só depois de fetch bem-sucedido pós-montagem (`isFetchedAfterMount && !isError`; o 1º é true também após erro); id ausente em cache antigo → refaz 1× (`hasRefetchedRef`) — `src/modules/account/controllers/use-address-form.ts`
- [orq] `setUser` do Sentry agora em `src/app/use-report-signed-in-user.ts` (busca `/me` 1× no login mesmo fora do Início); formulários da conta alinhados ao início da coluna (sem `margin-inline: auto`) — `src/modules/account/presentation/components/form.module.css`

## WC-010 · 2026-12-19 · APPROVED (1 round, QA opus)
- [impl] Confirmar troca de e-mail valida o corpo dos tokens (`toConfirmedSessionTokens`, datasource devolve `unknown`) antes do `startSession`: rotas que revogam sessões antigas precisam de mapper fail-closed — `src/modules/auth/data/repository/email-change-repository.ts`
- [impl] Devolver a promise do `invalidateQueries` no `onSuccess` faz o `mutateAsync` esperar o refetch do `/me`; só refaz se houver observer com `queryFn` (no teste, montar `useMeQuery({ isReader: true })`) — `src/modules/auth/data/queries/use-confirm-email-change-mutation.ts`
- [impl] `validateCurrentPassword`/`CURRENT_PASSWORD_REQUIRED` em `src/shared/validation/person-validation.ts` (reexportados por `auth-validation.ts`), usados por Alterar senha e Alterar e-mail
- [impl] Teste de duplo envio: `user.dblClick` passa mesmo sem a trava (botão já ocupado); provar com dois `fireEvent.submit(form)` no mesmo `act`. jsdom em `type="email"` corta espaços finais e ignora `maxLength` — `src/test/modules/auth/controllers/use-change-email-form.test.tsx`
- [impl] Link de menu sem `end` fica `aria-current` nos passos aninhados — `src/modules/account/presentation/pages/AccountLayout/AccountLayout.tsx`
- [qa] 🟢 Usar o mapper fail-closed também em `password-repository.ts:22`; `ChangeEmailForm.module.css` duplica o `form.module.css` da conta
- [orq] 🟢 Navegador a 320: CEP quebra no hífen ("01310- / 100") no endereço padrão da Conta — usar hífen inseparável/`white-space: nowrap` no CEP; e2e real (Mailpit) ok: troca → código → Conta com e-mail novo verificado, sessão mantida

## WC-003 · 2026-12-19 · APPROVED (1 round)
- [impl] Explorar: estado na URL (`busca` → API `q`, `pagina` → `page = n-1`), canonizado com replace pela página; o controller não importa React Router; `GET /stores` não tem filtro por tipo de serviço (o `?servico=` do design não existe na API) — `src/modules/stores/presentation/pages/ExplorePage/ExplorePage.tsx`
- [impl] Com `keepPreviousData`, falha numa chave nova deixa `data === undefined`; manter a página anterior com erro exige cópia no controller — `src/modules/stores/controllers/use-explore.ts`
- [impl] `StoreCard` (shared), `storesKeys`, `paths.storeProfile`/`storeProfilePath`, chunk lazy `stores-pages.ts` prontos para WC-004/WC-012 — `src/modules/stores/`
- [impl] Busca do cabeçalho é formulário real (`HeaderSearch` → `/explorar?busca=`), oculto em `/explorar` via `useMatch`; regra `.links + .accountList` mantém a Conta à direita sem o slot — `src/navigation/SiteLayout/`
- [impl] Teste: `LocationProbe` tem `data-testid="search"`; `requestsSince(from)` expõe configs axios (ex.: sem Authorization em rota pública) — `src/test/support/`
- [qa] `/explorar` é a única rota de visitante com requisição (1 `GET /stores`) — `src/test/navigation/request-inventory-guest.test.tsx`
- [orq] Navegador: 320 (1 coluna, sem rolagem lateral) e 1280 (coluna de busca 280 + 2 colunas); busca "amigo" filtra e vai para a URL. Seed atual: as 3 lojas demo têm serviços (Empório Felino incluso)

## WC-004 · 2026-12-19 · APPROVED (1 round)
- [impl] Perfil da loja: `GET /stores/{id}` + `GET /stores/{id}/services` (paginado, "Mostrar mais serviços"); `storesKeys.services(id)` fica sob `detail(id)` (invalidar o detalhe leva os serviços; `lists()` não) — `src/modules/stores/data/queries/stores-keys.ts`
- [impl] Contrato para a WC-005: `bookingPath(storeId, serviceId)` + `BOOKING_SERVICE_PARAM` ('servico'); `acceptedSizesLabel` e `formatDuration` prontos para reuso — `src/navigation/paths.ts`, `src/shared/utils/pet-sizes.ts`, `src/shared/utils/duration.ts`
- [impl] `Button` respeita `aria-busy` vindo de fora: botão "ocupado mas focável" = `aria-busy` + `aria-disabled` (sem `isLoading`, que desabilita e perde o foco); falha da próxima página troca o mesmo botão para "Tentar novamente" + `role="alert"` — `src/shared/components/Button/Button.tsx`
- [impl] Em `visually-hidden`, espaço inicial some do nome acessível: deixar o espaço fora do span — `src/modules/stores/presentation/components/StoreContacts/StoreContacts.tsx`
- [impl] Título só visível no desktop: `composes: visually-hidden from global` e desfeito em 1024 com seletor de duas classes (`.info .infoTitle`) — `src/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.module.css`
- [impl] "Agendar" de visitante: foca o link antes de abrir o `LoginPromptDialog` (Safari não foca no clique) para o foco voltar a ele; clique com Ctrl/⌘/Shift/Alt/meio segue o href — `src/modules/stores/presentation/pages/StoreProfilePage/StoreProfilePage.tsx`
- [qa] 🟡 corrigido pelo orq: grade ≥ 1024 com cartão em 2 linhas precisa de `grid-template-rows: auto 1fr` (senão a sobra do cartão alto abre vão entre capa e serviços); prop `bookRef` sem uso removida. 🟢 aberto: foco no 1º novo via `children[i]?.querySelector('a')` depende do DOM; "N serviços" conta linhas carregadas
- [orq] Navegador: 320 (Agendar 48 px largura total, sem rolagem lateral), 768 (contatos em 2 colunas), 1280 (cartão 380 à direita, vão capa→serviços 32 px); visitante: sheet sem mudar URL, Esc devolve foco ao Agendar, Entrar → login → volta a `/lojas/<id>`; logado vai ao placeholder; `/lojas/abc` e UUID inexistente → "Loja indisponível" com foco

## WC-006 · 2026-12-19 · APPROVED (1 round)
- [impl] Bloquear uma ação por requisitos: `useAccountRequirementsChecklist({ action: 'booking', getSelection, onContinue, ... })` + `<AccountRequirementsDialog {...dialogProps} />`; `gate` (checking/ready/blocked/unavailable) decide quando o host começa; `openFromApiError` trata o 403 `ACCOUNT_REQUIREMENTS_NOT_MET` (todas as pendências de uma vez) — `src/navigation/use-account-requirements-checklist.ts`
- [impl] Contrato de retorno só no estado de navegação: clique na linha faz replace com `requirementsResume` e depois push de `{ returnTo, resume }`; as páginas de destino voltam com `navigate(returnTo, { replace: true, state })`; leitores fail-closed e `returnTo` via `toSafeReturnPath` — `src/navigation/requirements-return.ts`
- [impl] `revalidate` nunca rejeita e junta-se a GET em voo (`refetch({ cancelRefetch: false })`); `readMissingNow()` lê o cache direto após o `await` — `src/data/queries/use-account-requirements.ts`
- [impl] `PetForm` ganhou `cancelState`; `VerifyEmailLocationState` aceita `resume`; `ButtonLink` aceita `state`; `Dialog` ganhou `titleClassName`; `RequirementRow` e `--icon-tile-size` são compartilhados — `src/shared/`, `src/navigation/AfterSignInRedirect.tsx`
- [impl] Teste que renderiza a rota de agendamento logado precisa de `/me` mockado (`vi.spyOn(meRepository, 'get')` + `onTestFinished(mockRestore)`) e `findBy` — `src/test/navigation/RootRouter.test.tsx`
- [qa] 🟡 corrigidos: teste próprio da `BookingPlaceholderPage` (4 estados do gate + foco no h1); o `gate` é vivo (pode voltar a `blocked`), então a WC-005 trava `ready` depois de atingido (nota adicionada ao spec da WC-005). 🟢 corrigido: título ≥ 768 com `padding-inline-end` para não passar sob o X
- [orq] Navegador com conta nova (e-mail não verificado, sem pet): 1 checklist com 2 linhas a 390, 1 `GET /me`, foco no h2; Cadastrar pet → salvar volta ao agendamento com "Pronto"; Voltar do navegador reabre; Verificar agora sem reenvio → código do Mailpit → Continuar volta com "Tudo pronto"; 768 diálogo central com X, Tab preso, Esc → foco no h1; título termina 8 px antes do X

## WC-005 · 2026-12-19 · APPROVED (1 round)
- [impl] Dados de pets movidos para `src/data/` (model, dto, datasource, repository, keys, `use-pets-query`) para o agendamento ler sem importar o módulo pets — `src/data/queries/use-pets-query.ts`
- [impl] Fluxo de agendamento em `modules/appointments` (chunk lazy `appointments-pages`): passo na URL (`passo=horario|confirmar`), rascunho em sessionStorage `petapp.booking-draft` (`{v:1, ownerId, draft}`, fail-closed, ids validados com `isUuid`), precedência retomada > rascunho do mesmo serviço > vazio, guarda só depois de pets/profissionais/serviço resolvidos; erro em pets conta como resolvido e volta ao passo 1 sem reconciliar — `src/modules/appointments/controllers/use-booking-flow.ts`, `src/store/use-booking-draft-store.ts`
- [impl] Rascunho é do usuário do `/me` (`claimOwner` via assinatura do query cache) e é limpo no fim da sessão e no boot sem sessão; outro usuário → rascunho reduzido a loja+serviço — `src/app/use-clear-cache-on-session-end.ts`
- [impl] Layout focado < 768 logado na rota de agendamento (`useMatch(paths.booking)` + `.focused`): esconde header e tab bar; `.focused > .main` coluna flex, `.screen`/`.page` `flex: 1` e ActionBar `margin-top: auto` + sticky, para a barra ficar no rodapé mesmo com pouco conteúdo — `src/navigation/SiteLayout/`
- [impl] ActionBar (< 1024) e aside (≥ 1024) são exclusivos só por CSS: no jsdom há 2 "Continuar" (`getAllByRole(...)[0]`) — `src/test/modules/appointments/presentation/pages/BookingPage/BookingPage.integration.test.tsx`
- [impl] Novos compartilhados: `ChoiceChip`, `DayPicker` (contagem com `inline-size: min-content` para quebrar igual), `SlotGrid`, `Stepper`, `ActionBar`, `Button.trailingIcon`, `uuid.ts`; `RequirementsLinkState.resume: null` = "só voltar" (`toReturnOnlyLinkState`)
- [impl] Link para rota lazy renderiza em transição: no teste, `findBy` o título novo antes de ler o probe de pathname; regra `react-hooks/set-state-in-effect` → ajustar estado no render, efeitos só com `useEffectEvent`
- [qa] 🟢 abertos: título do documento fica "Agendar" nos 3 passos; região viva que monta já com "Carregando horários" pode não ser anunciada; de 768 a 1023 não há "Voltar" na página nos passos 2/3 (conforme spec); `openDraft` grava no store dentro de inicializador de `useState`
- [orq] Navegador (Loja Demo, Thor médio): "Banho porte grande" desabilita Thor com motivo + vazio "Nenhum pet compatível"; passo 2 com dias/horários, "Horários de Brasília", barra com "Seg, 21 dez · 09:00"; recarregar em `passo=confirmar` mantém tudo; Voltar mantém dia/horário; 1280 com Resumo à direita; 320/390 sem rolagem lateral, barra no rodapé (curto e rolando), "Escolha um pet." ao continuar sem pet

## WC-017 · 2026-12-19 · APPROVED (2 rounds)
- [impl] Dados de agendamentos em `src/data/` (keys `list(scope)`/`detail(id)`/pet agenda, model `Appointment`, `toAppointment` fail-closed com status desconhecido → `UNKNOWN`, DTOs, datasource/repository com `create`/`get`, `use-appointment-query`); mutation de criar e `availabilityKeys` ficam no módulo — `src/data/queries/appointments-keys.ts`
- [impl] Fluxo que sai depois de uma mutation precisa parar o guarda ANTES das invalidações: `onCreated` chamado primeiro no `onSuccess` → `flow.leave()` (`isLeaving` desliga guarda, reconcile e queries de disponibilidade/agenda do pet; rascunho resetado no unmount, ou na hora se já desmontou via `isMountedRef`) — `src/modules/appointments/controllers/use-booking-flow.ts`, `data/queries/use-create-appointment-mutation.ts`
- [impl] Trava de envio de hook que vive na tela inteira (sobrevive à troca de passo): só o sucesso mantém a trava; todo erro solta, inclusive os que navegam — `src/modules/appointments/controllers/use-booking-confirm-step.ts`
- [impl] Agendamento não tem Idempotency-Key (só pedidos); rede de segurança = 409 `PET_SCHEDULE_CONFLICT` no retry + "Confira em Agenda" após erro de rede (igual ao mobile)
- [impl] `ApiError.rawDetails` + `getApiErrorRawDetails` (validar forma antes de usar); `Button.labelSuffix`; `TextAreaField.counter` (anúncio por limiar 50/10/0 em região status separada); `clearErrors` no onChange para erro de servidor do campo
- [impl] Página `/agenda/:id/confirmado`: 0 requisições vindo do fluxo (`setQueryData(detail)` + `FRESHNESS.live` 30 s), 1 GET na recarga, foco no h1, aba Agenda ativa
- [qa] R1 🔴 trava presa após SLOT_UNAVAILABLE/PROFESSIONAL_NOT_FOUND/PET_SIZE_NOT_ACCEPTED (corrigido + 3 testes de 2º envio); 🟡 201 tardio após unmount deixava rascunho; 🟡 erro da observação não limpava ao editar. Testes que visitam o passo 3 duas vezes faltavam — padrão: testar o 2º envio depois de cada erro que muda de passo
- [orq] 🔴 achado só no navegador (jsdom não pegou): 201 voltava ao passo 2 com "Algumas escolhas mudaram" porque o refetch das invalidações mostrava o horário recém-agendado e o guarda reconciliava; corrigido com `isLeaving` + teste que reproduz a ordem. Navegador: 22/12 09:00 → `/agenda/<id>/confirmado` direto, rascunho null, recarga 1 GET, Voltar → passo 2 → passo 1; passo 3 a 1280 (aside Confirmar/Voltar) e 320 (barra 24 px abaixo da observação, sem rolagem lateral); 22/12 passou a 7 horários (conflito do Thor escondido)

## WC-007 · 2026-12-19 · APPROVED (1 round)
- [impl] Agenda `/agenda` (Próximos | `?aba=anteriores`, inválido → replace para `/agenda`) com "Mostrar mais agendamentos" (20 por vez) e detalhe `/agenda/:id` com cancelar (só SCHEDULED futuro; sheet < 768, diálogo ≥ 768; foco inicial no Voltar; Esc bloqueado com pedido em voo) — `src/modules/appointments/presentation/pages/{AgendaPage,AppointmentDetailPage}/`
- [impl] Lista infinita e cache de listas em `src/data/queries` (`useAppointmentsInfiniteQuery`, `APPOINTMENTS_PAGE_SIZE = 20`, `findInFreshAppointmentLists` — só chaves `list(scope)` exatas, success, não invalidadas e frescas; `listSeed` genérico não serve para páginas infinitas; `removeFromFreshUpcomingList` baixa `totalItems` em todas as páginas) — `src/data/queries/appointments-list-cache.ts`
- [impl] Rótulos compartilhados prontos para a Home: `statusLabel`/`statusTone`/`appointmentShortDateLabel`/`appointmentTimeLabel` e datas civis — `src/shared/utils/{appointment-labels,civil-date-labels}.ts`
- [impl] `SegmentedNav` (nav de links com `aria-current`, ícone de check decorativo) para abas na URL; `SegmentedField` continua para rádios de formulário — `src/shared/components/SegmentedNav/`
- [impl] `Page` ganhou `breadcrumb` e `actionsPlacement: 'end' | 'start'`; `isFocusLost` foi para `src/shared/helpers`; `PlaceholderPage` foi removido (ctx-projeto e ctx-feature-layout-theme ainda o citam — atualizar na curadoria)
- [impl] `Dialog` copia props para refs num efeito que roda depois do cleanup do `isOpen`: o alvo de foco ao fechar tem de ser um ref que a página preenche antes de fechar — `src/modules/appointments/presentation/pages/AppointmentDetailPage/AppointmentDetailPage.tsx`
- [qa] Aprovado na 1ª rodada; 🟢 corrigidos: contagem após cancelar, imports de data do shared, selo ao lado do h1 a 1280. 🟢 aberto: `cancelNotFound` sobrevive a troca de `:appointmentId` (usar `key` se surgir link detalhe→detalhe)
- [orq] Navegador: lista a 320 (abas 44 px, sem rolagem lateral), abas com Voltar e `aba=xyz` → `/agenda`; detalhe aberto sem requisição; cancelar 22/12 09:00 real → "Cancelado pelo cliente", foco no h1, linha saiu de Próximos e apareceu em Anteriores; 1280 com aside 320 e selo ao lado do título; "Sua observação" aparece no detalhe

## WC-012 · 2026-12-19 · APPROVED (1 round)
- [impl] Movidos para `src/data/`: camada de dados de lojas (`storesKeys`, `useStoresQuery`, `Store`, repository); `toStoreCardView` → `src/shared/utils/store-card-view.ts`; `isPlainLeftClick` compartilhado (não checa `defaultPrevented`: o chamador soma `event.defaultPrevented ||`) — `src/shared/helpers/is-plain-left-click.ts`
- [impl] Busca compartilhada `src/navigation/ExploreSearchForm` (`variant` header/hero; botão sempre com texto real "Buscar", só ícone < 768); `SiteHeader` esconde a busca em `/` e `/explorar`
- [impl] Início: cada seção usa o hook da página dona com os mesmos params (`useAppointmentsInfiniteQuery('upcoming')`, `usePetsQuery()`, `useStoresQuery({ offer: 'services', q: '', page: 0 })`) — zero requisição extra; inventários de requisição de visitante e logado em `src/test/navigation/request-inventory-{guest,signed-in}.test.tsx`
- [impl] Orçamento do JS: a Início é ansiosa e puxou dados de lojas/StoreCard para o principal (493,5 kB); `AccountSections` (próximo agendamento + pets, só logado) virou chunk lazy com Suspense próprio na grade (`SectionLoading` com os títulos reais) → principal 480,5 kB. Próximos candidatos a sair do principal: vitrine de lojas e caminho do `LoginPromptDialog` — `src/modules/home/home-account-sections.ts`
- [impl] `queryClient.clear()` no fim da sessão faz a vitrine montada pedir de novo: sair na Início = `POST /auth/logout` + 1 `GET /stores` público (0 `/me*`); `SectionHeading` com `min-height: var(--touch-target)` alinha títulos com e sem link; `ButtonLink.labelSuffix`; token `--showcase-card-width`
- [impl] Teste: `vi.mock` de chunk lazy pode devolver promise pendente para provar que visitante não pede o chunk e testar o fallback; após `mountReloaded()` o primeiro `main` é o do splash (usar `screen.*`)
- [qa] Aprovado na 1ª rodada; 🟡 orçamento (resolvido com o chunk lazy); 🟢 abertos: `ExploreSearchForm` importa `modules/stores/service/explore-params` (mover para shared); A3 (próximo item pode ter começado dentro dos 30 s de cache)
- [orq] Navegador: logado a 320 (vitrine rola só ela, sem rolagem lateral da página) e 1280 (cartões lado a lado, títulos alinhados em 408 px, 4 atalhos, sem busca no cabeçalho); visitante: 1 `GET /stores`, atalho "Cadastrar pet" abre o sheet sem mudar a URL, Esc devolve o foco
