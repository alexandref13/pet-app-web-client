# Arquitetura — Web-client (site do cliente)

Site do cliente **React + TypeScript** (Vite), criado a partir do dashboard `../web` (mesmo código-base),, só **componentes funcionais e hooks**, organizado por **módulos** (`src/modules/<module>/`). É a **mesma arquitetura do app mobile** (`../mobile/docs/arquitetura.md`): mesmas camadas, mesmos nomes e as mesmas libs de dados/estado/formulário; muda só o que é de plataforma (DOM, roteador, estilos, testes). Estilo de código em [padrao-de-codigo.md](padrao-de-codigo.md). O contrato da API é do backend: `../backend/docs/api/` (somente leitura).

## Stack

| Área | Tecnologia | Uso | Equivalente no mobile |
|---|---|---|---|
| Plataforma/UI | React + React DOM + TypeScript (`strict`) — Vite | Páginas e componentes | React Native + Expo |
| HTTP | Axios | Chamadas ao backend, **somente em `datasource/`** | igual |
| Estado de API | React Query (TanStack Query) | Cache, refetch, loading/erro de tudo que vem da API | igual |
| Estado global | Zustand | Sessão, preferências e estado de cliente compartilhado | igual |
| Formulários | React Hook Form | Todo formulário | igual |
| Rotas | React Router (modo declarativo: `BrowserRouter` + `Routes`) | Rotas públicas × autenticadas, layout do site | React Navigation |
| Estilos | CSS Modules + tokens em CSS variables (`src/shared/theme/tokens.css`) | `<Componente>.module.css` | `StyleSheet` + `src/shared/theme` |
| Armazenamento do refresh token | `localStorage` (via `token-storage.ts`) | Ver ADR 2026-11-25 | `expo-secure-store` |
| Testes | Vitest + jsdom + React Testing Library + user-event + jest-dom | Unitários e de página — todos em `src/test/` | Jest + RNTL |

> Versões instaladas ficam em `ctx-stack`. **Não adicionar libs sem spec.**

### Regras de uso

**Axios**
- Uma única instância autenticada em `src/data/datasource/http-client.ts` (baseURL do ambiente, timeout, interceptors) e um cliente cru em `auth-http-client.ts` (refresh/logout).
- **Somente `datasource/` importa Axios** (o ESLint bloqueia `axios` fora de `data/datasource/` e de `src/test/`).
- O access token é injetado pelo interceptor; renovação no `401 UNAUTHORIZED` também é do interceptor (single-flight, ver [Sessão](#sessão-e-autenticação)).
- Erros HTTP viram `ApiError` (`status`, `code`, `message`, `details`, `traceId`, `retryAfterSeconds`).
- Rotas públicas do backend (sem `Authorization` e sem refresh) ficam em `src/data/datasource/public-routes.ts`.
- Upload multipart: `httpClient.postForm` com `File`/`Blob` do navegador (a instância tem `Content-Type: application/json`). Nunca escrever boundary.

**URL da API e CORS**
- O backend **não tem CORS**. Em dev o navegador chama **`/api`** (mesma origem) e o proxy do Vite repassa para `DEV_BACKEND_URL` (padrão `http://localhost:8080`), tirando o prefixo — `vite.config.ts`.
- `VITE_API_URL` define a base vista pelo navegador (padrão `/api`), lida só em `src/app/config/app-config.ts`. Tudo que começa com `VITE_` vai para o bundle: **nada secreto**.
- Hospedar em produção (mesma origem com proxy reverso **ou** CORS no backend) é decisão pendente — ver *Pendências*.

**React Query** — igual ao mobile
- Todo dado que vem da API mora no React Query; **nunca copiar para Zustand nem para `useState`**.
- Query keys centralizadas por módulo (`<recurso>Keys`) e hooks `use<Recurso>Query` / `use<Ação><Recurso>Mutation` em `data/queries/`; a função de busca chama o **repository**.
- Mutations invalidam/atualizam as keys afetadas. Um único `QueryClient` (`src/app/query-client.ts`, retry só para rede/timeout).
- O cache é limpo quando a sessão termina (`use-clear-cache-on-session-end.ts`).

**Zustand** — igual ao mobile
- Só estado **de cliente** compartilhado (sessão, preferências, filtros que atravessam páginas).
- Store de um módulo em `modules/<module>/store/`; de 2+ módulos em `src/store/`. Sempre com seletor; objeto → `useShallow`.
- Store sem I/O: quem persiste ou chama a rede é o repository.

**React Hook Form** — igual ao mobile
- `useForm` fica no **controller**; a página/componente recebe `register`/`control`, `errors`, `submit`.
- Validação num único lugar (validadores puros em `service/`), espelhando o backend; `422` aplicado nos campos com `applyApiFieldErrors`.

**React Router**
- Caminhos só em `src/navigation/paths.ts` (`paths.<nome>`); nunca URL literal em página/componente.
- `RootRouter` escolhe pelo `status` da sessão: `unknown` → `SplashScreen`; `authenticated` → `PrivateRoutes` (dentro do `SiteLayout`; sem porteiro, toda conta é cliente); `unauthenticated` → `PublicRoutes`.
- Rota desconhecida: nas públicas → `Navigate` para `/entrar` (`paths.login`); nas privadas → `AfterSignInRedirect` (Início, ou "Confirmar e-mail" logo após o cadastro).
- Página, busca e filtros de lista ficam na URL (`useSearchParams`), lidos pela página e passados ao controller.
- As 5 abas (iguais às do mobile) em `src/navigation/nav-items.ts`: links no cabeçalho ≥ 768, barra de abas embaixo < 768.
- Controllers **não** importam React Router: a página recebe `useNavigate()` e passa callbacks (`onSaved: () => navigate(paths.pets)`).

## Estrutura de pastas

```
src/
  main.tsx                      # createRoot + StrictMode + CSS global
  app/                          # bootstrap: App, AppProviders (QueryClient, BrowserRouter), config, SplashScreen, boot da sessão,
                                #   sync de sessão entre abas
  navigation/                   # RootRouter, PublicRoutes, PrivateRoutes, SiteLayout (cabeçalho + abas), paths.ts, nav-items.ts
  modules/
    <module>/                   # kebab-case: auth, pets, products...
      presentation/
        pages/                  # uma pasta por página (rota): <Nome>Page/<Nome>Page.tsx + .module.css
        components/             # componentes usados só por este módulo
      controllers/              # hooks use<Module>, use<Module><Página>, use<Ação><Entidade>Form
      service/                  # (opcional) regras de negócio puras (sem React, sem Axios)
      store/                    # (opcional) Zustand do módulo
      data/
        datasource/             # Axios (via http-client) → retorna DTO
        repository/             # chama o datasource e mapeia DTO ↔ model
        models/                 # (opcional) tipos de domínio do módulo
        dtos/                   # (opcional) formato da API (snake_case)
        queries/                # (opcional) query keys + hooks React Query
  shared/
    components/                 # genéricos: Button, Loading, ErrorState, EmptyState, Page...
    utils/                      # funções puras genéricas (datas, strings, dinheiro)
    helpers/                    # apoio genérico com conhecimento do app (ApiError → mensagem, 422 no RHF)
    validation/                 # (opcional) regras de formulário usadas por 2+ módulos
    theme/                      # tokens.css (CSS variables) + global.css
  data/                         # dados usados por 2+ módulos (http-client, sessão, /me, imagens/upload...)
    datasource/ repository/ dtos/ models/ queries/
  store/                        # stores Zustand usadas por 2+ módulos (ex.: sessão)
  test/                         # TODOS os testes, espelhando src/
    support/                    # fixtures e wrappers (renderWithProviders, QueryWrapper, session)
```

- Única diferença de nome em relação ao mobile: **`presentation/pages/`** (rotas do navegador) no lugar de `presentation/screens/`, e `navigation/` usa React Router.
- **Pasta opcional só é criada quando necessária.** Módulo mínimo = `presentation/` + `controllers/`.
- Um módulo não importa arquivos internos de outro: o compartilhado sobe para `src/data/`, `src/store/` ou `src/shared/`.

## Camadas

Dependência sempre **para baixo** (idêntico ao mobile):

> **`presentation → controllers → (service | store | data)`**  ·  dentro de `data`: **`queries → repository → datasource → http-client`**

| Camada | Responsabilidade | Pode importar | Não pode importar |
|---|---|---|---|
| `presentation/pages` | Renderiza, liga eventos ao controller e navega (`useNavigate`, `paths`) | controllers do módulo, `presentation/components`, `src/shared/*`, `src/navigation/paths`, `import type` de models, funções puras e constantes do `service/` do módulo (exceção aceita, abaixo) | store, data, Axios, React Query |
| `presentation/components` | UI pura por props | `src/shared/*`, `import type` de models, `Controller`/`useController` do RHF (com `control` por props), tipos/constantes do `service/` do módulo | controllers, store, data, `useForm` |
| `controllers` | Hooks que orquestram UI ↔ queries/store/service; expõem estado pronto (`isLoading`, `isError`, `isEmpty`) e ações com verbo; `useForm` | `data/queries`, `data/models`, `store`, `service`, `src/store`, `src/shared`, `src/data/queries` | Axios, datasource, repository, DTOs, JSX, React Router |
| `service` | Regras de negócio puras | models, `src/shared/utils` | React, store, Axios |
| `store` | Estado global de cliente (Zustand) | models, `src/shared/utils` | queries, controllers, presentation |
| `data/queries` | Query keys + hooks React Query | `data/repository`, models | datasource, Axios, presentation |
| `data/repository` | Chama o datasource e mapeia DTO ↔ model | `data/datasource`, models, DTOs; `src/store/use-session-store` (somente `session-repository`) | Axios, queries, controllers |
| `data/datasource` | Fala com o backend via `httpClient`; retorna DTO | `src/data/datasource/http-client`, DTOs | models, repository, controllers |
| `navigation` | Rotas, guarda por sessão, layout | páginas dos módulos, `src/app/SplashScreen`, `src/store/use-session-store` (só leitura do `status`), `src/store/use-email-verification-prompt-store` | data, controllers |

- **DTO nunca sai de `data/`.** DTOs seguem o JSON do backend (`snake_case`); models usam `camelCase`.
- **Exceção aceita (WEB-003, igual ao mobile):** páginas e componentes podem importar do `service/` do próprio módulo **funções puras, tipos e constantes** (formatação para exibição, parse/serialização dos parâmetros da URL, limites de campo); e o `service/` pode importar `src/navigation/paths` para montar destinos de navegação. Nunca regra que chame rede, store ou React Query.

## Sessão e autenticação

Mesmo desenho do mobile (`../mobile/docs/arquitetura.md` § Sessão), contrato em `../backend/docs/api/auth.md`. Código: `src/data/datasource/{http-client,auth-http-client,session-bridge,token-storage}.ts`, `src/data/repository/session-repository.ts`, `src/store/use-session-store.ts`, `src/app/{setup-session-bridge,use-bootstrap-session}.ts`.

- **Tokens:** `access_token` só em memória (Zustand); `refresh_token` no `localStorage` (`petapp.refresh_token`).
- **Boot:** `SplashScreen` → `restoreSession()`: com refresh token → `POST /auth/refresh` → `authenticated`; sem → `unauthenticated` (sem rede). Falha transitória → erro com "Tentar novamente".
- **401 `UNAUTHORIZED`:** um único refresh por vez (single-flight), troca os **dois** tokens e repete a requisição uma vez.
- **Refresh recusado** (400/401/422) → limpa sessão + cache → rotas públicas.
- **Logout:** limpa local primeiro, depois `POST /auth/logout` (melhor esforço).
- **Cliente (WC-001):** qualquer conta entra (sem porteiro nem 403 que encerre a sessão). O motivo do fim da sessão (`endReason`: só `expired`) fica no store da sessão e vira aviso na página de entrar.
- **Cadastro (WC-001, igual ao mobile):** `POST /users` (202) seguido de login automático; o pedido "Confirmar e-mail" fica num store só de memória e o `AfterSignInRedirect` o consome.
- **Várias abas (WEB-002):** cada aba tem seu access token. O refresh e o login/logout são serializados entre abas pelo Web Lock `petapp.session` (`session-lock.ts`; sem `navigator.locks` roda direto), e o evento `storage` do refresh token (`setup-session-sync.ts`) propaga login e logout para as outras abas; assim o refresh rotacionado por uma aba não derruba a outra.

## Serviços externos: porta, adaptador e injeção

Todo serviço de terceiro, ou seja, qualquer SDK ou API externa que não seja o nosso backend, entra **atrás de uma abstração**, com o fornecedor **injetado** num lugar só. Exemplos: monitoramento de erros (Sentry), web push (Push API + service worker), analytics, mapas/geocoding, pagamento. Assim dá para trocar de fornecedor, desligar o serviço ou testar sem ele, sem mexer em módulo nenhum e sem ficar preso a ninguém.

1. **Porta (a abstração):** interface TypeScript no **nosso vocabulário**, em `src/shared/<capacidade>/` (ex.: `CrashReporter`, `PushNotifications`).
   - O nome é da capacidade, nunca do fornecedor: `ErrorReporter`, não `Sentry`.
   - Tipos, enums e erros do SDK **não aparecem** na porta: ela recebe e devolve tipos nossos.
2. **Adaptador nulo (`noop`):** mora junto da porta, em `src/shared/<capacidade>/`, e é o **padrão** até alguém registrar outro.
   - Vale nos testes e sempre que o serviço não estiver configurado.
   - Em `yarn dev`, o spec de cada serviço decide: monitoramento de erros fica desligado (não suja o painel), push fica ligado (senão não dá para testar no aparelho).
   - O app nunca quebra porque um serviço externo está fora do ar, sem credencial ou desligado.
3. **Adaptadores de fornecedor:** um arquivo por fornecedor em `src/app/adapters/<fornecedor>-<capacidade>.ts`, implementando a porta.
   - **Só o adaptador importa o SDK.** Cada SDK novo ganha uma regra `no-restricted-imports` no ESLint, liberada só para o seu adaptador e para o teste dele.
   - O adaptador **nunca lança**: ele captura a falha do SDK e segue em frente. Também traduz para os nossos tipos o que vier do SDK.
4. **Injeção (raiz de composição):** a escolha do adaptador acontece **só** em `src/app/services.ts`, no boot, antes de renderizar, a partir da config (`src/app/config/app-config.ts` (`VITE_*`)).
   - Cada porta expõe uma fachada (`crashReporter`, `errorReporter`…) e uma função de registro (`registerCrashReporter(adapter)`). Só `src/app/` chama a função de registro.
   - Módulos, controllers, repositories e componentes importam **a fachada da porta**, nunca um adaptador.
   - **Trocar de fornecedor = escrever um adaptador novo e mudar uma linha em `services.ts`.**
- **Carga sob demanda:** o adaptador pode carregar o SDK com `import()` dinâmico para não pesar no bundle inicial; enquanto não carrega, a fachada guarda o que precisar (fila curta) ou descarta, nunca bloqueia a página.
5. **Testes:**
   - O teste registra um **fake** da porta (ou usa o `noop`) e confere as chamadas na porta.
   - Só o teste do próprio adaptador mocka o SDK.
6. **Spec:** toda task que traz um serviço externo diz qual é a porta, qual o adaptador, como ele é registrado e qual o comportamento quando o serviço está desligado.

## Erros da API

- Corpo padrão do backend: `{ error: { code, message, details[], trace_id } }` (`../backend/docs/api/errors.md`).
- `ApiError` é o único erro que sai do `datasource`; `message` já vem em português e pode ser exibida.
- `422` → campos do formulário; `429`/`503` → `message` + `Retry-After`; sem rede/timeout → `NETWORK_ERROR`/`TIMEOUT` com mensagem local.

## Pendências (decisão humana)

- **Refresh token no navegador:** `localStorage` é legível por qualquer script da página (XSS). Alternativa mais segura: cookie `httpOnly; Secure; SameSite=Strict` emitido pelo backend (task `API-<n>`).
- **Hospedagem/CORS em produção.**

## Decisões de arquitetura

Registre decisões relevantes como ADR curto (data · decisão · motivo).

- 2026-11-25 · Web como projeto separado (`web/`), com a **mesma arquitetura e as mesmas libs de dados do mobile** (Axios, React Query, Zustand, React Hook Form, TS strict) · um time, um jeito de escrever; código e padrões portáveis entre os apps.
- 2026-11-25 · Vite + React Router (declarativo) + CSS Modules com tokens em CSS variables + Vitest/RTL · equivalentes web de Expo, React Navigation, `StyleSheet`/theme e Jest/RNTL; Vitest tem a API do Jest.
- 2026-11-25 · Sessão portada do mobile sem mudar o desenho (bridge, single-flight, store só em memória); refresh token no `localStorage` por falta de armazenamento seguro no navegador · contrato atual do backend devolve o refresh no corpo; cookie `httpOnly` exige task no backend.
- 2026-11-25 · Proxy `/api` do Vite em dev · o backend não tem CORS.
- 2026-11-25 · Páginas em `presentation/pages/` (não `screens/`) · nome natural no navegador; resto da estrutura igual ao mobile.
- 2026-11-25 · O app vira um **marketplace de lojas**. O dashboard é **só dos lojistas**: cada lojista pertence a **exatamente uma loja**, uma loja tem **N lojistas**, todos com as mesmas permissões, e cada um gerencia os produtos e serviços da própria loja (preço definido pela loja). Clientes são os usuários do app mobile; um lojista pode usar o app com a mesma conta, só como cliente. **Sem cadastro no dashboard** no começo (lojas e lojistas criados por comando no backend). O login recusa conta sem loja · decisão do usuário; separa gestão da loja do uso como cliente (roadmap: API-011…013, WEB-002…004, MOB-011).
- 2026-11-25 · Todos os testes em `src/test/`, espelhando `src/`, imports por `@/` · mesmo padrão do mobile e do backend.
- 2026-11-25 · Acesso ao dashboard decidido pelo `GET /me` (`store` presente) no `MerchantGate`, não por papel no token; `403` em `/merchant/**` encerra a sessão (WEB-002) · o backend (API-011) lê o vínculo a cada requisição; um lojista desvinculado sai na hora.
- 2026-11-25 · Sessão sincronizada entre abas com Web Locks (`petapp.session`) + evento `storage`, sem `BroadcastChannel` (WEB-002) · o refresh token rotacionado é um recurso único; serializar o refresh evita que uma aba invalide a outra.
- 2026-11-26 · Dinheiro: `formatCents` passa ao `Intl.NumberFormat` um decimal **em string** (exato, `lib` `ES2023.Intl`), nunca `cents / 100`; campos de valor são `type="text"` convertidos por `parseReaisToCents` (WEB-003), com a máscara de moeda do `MoneyField` (2026-11-26, pedido do usuário) · centavos grandes não perdem precisão; o input numérico do navegador arredonda e aceita notação científica.
- 2026-11-26 · Imagens/upload em `src/data/` (`images-datasource`, `images-repository`) e componentes `PhotoField`, `ButtonLink`, `Pagination`, `TextAreaField` em `src/shared/components` (WEB-003) · reutilizados por produtos e serviços (WEB-004).
- 2026-11-26 · **Todo serviço externo atrás de uma porta, com o fornecedor injetado** (seção *Serviços externos*): porta e `noop` em `src/shared/<capacidade>/`; adaptadores em `src/app/adapters/`, único lugar que importa o SDK; escolha só em `src/app/services.ts`. Vale também para o que já está entrando (Crashlytics/Sentry, push) · decisão do usuário: trocar de fornecedor ou desligar um serviço sem reescrever o app e sem ficar preso a ninguém.
- 2026-12-03 · **Web-client** (`web-client/`): site do cliente criado como cópia do dashboard (mesma stack, camadas, sessão, testes), sem o que é do lojista (porteiro, web push, avisos de agendamento, service worker, módulos da loja); telas e regras portadas do mobile; mobile-first com os cortes 768/1024/1200; porta 5174 em dev; IDs `WC-<n>` · decisão do usuário: mesmas techs e padrão de código do dashboard, mesmo padrão de telas do mobile. O visual do Figma (`../design/web-client-v1`) entra depois da validação.
