# Padrão de código — Web-client

Complementa [arquitetura.md](arquitetura.md). É o mesmo padrão do mobile (`../mobile/docs/padrao-de-codigo.md`) com as trocas de plataforma. Nos exemplos, os `import`s foram omitidos.

## Geral
- Código, nomes de arquivos e identificadores em **inglês**; textos de UI em **português**.
- Comentários no código podem ser em **português**. Tasks, specs e relatórios de QA em **inglês**.
- Funções pequenas e com um propósito. Sem números mágicos.
- Sem código morto, `console.log` (o ESLint bloqueia) ou TODO sem ID (`// TODO(WEB-012): ...`).
- Não adicionar dependências sem o spec pedir.
- Imports com alias `@/` → `src/`.

## Nomes

| Tipo | Padrão | Exemplo |
|---|---|---|
| Componente/página | Pasta e arquivo `PascalCase`; páginas terminam em `Page` | `PetTable/PetTable.tsx`, `PetListPage` |
| Estilos | `<Componente>.module.css` na mesma pasta | `PetTable.module.css` |
| Testes | `<arquivo>.test.ts(x)` em `src/test/`, espelhando `src/` | `src/test/modules/pets/controllers/use-pets.test.tsx` |
| Hooks | `use*`; arquivo `kebab-case`; controller `use<Module>` | `controllers/use-pets.ts` → `usePets` |
| Hooks de formulário | `use<Ação><Entidade>Form` | `use-create-pet-form.ts` |
| Stores | `use<Nome>Store` | `src/store/use-session-store.ts` |
| Queries | `use<Recurso>Query`, `use<Ação><Recurso>Mutation`; keys `<recurso>Keys` | `usePetsQuery`, `petsKeys` |
| Datasource/repository/service | `kebab-case` com sufixo | `pets-repository.ts` |
| Tipos | `PascalCase`, sem `I`; DTO com `Dto`; props `<Componente>Props` | `PetDto`, `PetTableProps` |
| Rotas | `paths.<nome>` em `src/navigation/paths.ts` | `paths.pets` |

- Booleanos com `is/has/should`.
- `shared/utils/` = funções puras sem conhecimento do app; `shared/helpers/` = apoio que conhece tipos do app (`ApiError`, RHF).
- Termos do domínio seguem o glossário de `ctx-dominio`.

## React Query
Igual ao mobile: keys só via factory; um hook por query/mutation em `data/queries/`; `queryFn` chama o repository; mutation invalida as keys afetadas em `onSuccess`.

```ts
export function useCreatePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePetInput) => petsRepository.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: petsKeys.list() }),
  });
}
```

- Não copiar `data` para Zustand nem `useState`.
- **Mutation com dado sensível** (senha, código): `gcTime: 0` **e** `reset()` no `finally`.
- Tabelas paginadas: `useQuery` com a página nas keys e `placeholderData: keepPreviousData`; scroll infinito só se o spec pedir (`useInfiniteQuery`, `fetchNextPage({ cancelRefetch: false })`).
- Filtros/busca/página que precisam sobreviver a recarregar ou ser compartilhados por link ficam na **URL** (`useSearchParams`), lidos pela página e passados ao controller.

## Zustand
- Stores pequenas e por assunto; **sempre** com seletor (objeto → `useShallow`); sem dado de API; sem I/O.

## React Hook Form
- `useForm<CreatePetForm>` no controller; a página recebe `register`, `errors` e `submit`.
- Inputs nativos com `register` (no web não há o problema de input controlado do iOS); componentes não nativos (select customizado, data) com `Controller`/`useController`.
- Validadores puros em `service/` (`(value, formValues) => true | string`), mensagens iguais às do backend; o controller monta as `rules`.
- Nomes de campo = camelCase dos `field` do backend; 422 com `applyApiFieldErrors(error, setError, KNOWN_FIELDS)`; nenhum campo casou → mensagem geral do formulário.
- Submit protegido contra clique duplo (guarda com `useRef`, como no mobile); o botão fica `isLoading` durante o envio.
- `<form onSubmit={submit} noValidate>`: a validação é a do RHF, não a do navegador.

## Erros de API
- Tudo chega como `ApiError`; a tela mostra `message` (português). Nunca mensagem técnica crua.
- Códigos de erro no controller só via `@/shared/helpers/*` (controller não importa datasource).

## Tipagem
- `strict: true`, `verbatimModuleSyntax` (tipos com `import type`); sem `any` (o ESLint bloqueia).
- Models e DTOs separados; retornos públicos com tipo explícito.
- Sem `as` para silenciar erro; sem `@ts-ignore` (se inevitável, `@ts-expect-error` com motivo).

## Estilos
- CSS Modules: `<Componente>.module.css`, importado como `styles` e usado em `className={styles.x}`.
- Cores, espaçamentos, raios, fontes e medidas **só** via `var(--…)` de `src/shared/theme/tokens.css`. Sem hex/px soltos nos módulos (exceto `1px` de borda e `2px`/`3px` de spinner).
- Estilo inline só para valor dinâmico (ex.: largura calculada).
- Sem CSS global fora de `src/shared/theme/global.css`. Classe utilitária global só `.visually-hidden`.
- **Mobile-first:** o CSS padrão é o do celular (a partir de 320 px) e cresce com `@media (min-width: 768px | 1024px | 1200px)`.
- Dinheiro sempre em **centavos inteiros**; nunca ponto flutuante. Exibir com `formatCents` (`src/shared/utils/money.ts`, `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })` recebendo um decimal em string, nunca `cents / 100`). O cliente não digita valores (o `MoneyField` do dashboard não veio). O separador depois de "R$" é o do `Intl` (U+00A0): nos testes compare com `formatCents` ou com esse caractere.
- Link com aparência de botão usa `ButtonLink` (é um `<a>` de verdade), nunca `<Button onClick={navigate}>`.

## Estado e dados

| Tipo de estado | Onde |
|---|---|
| Dado da API | React Query |
| Global de cliente | Zustand |
| Filtros/página/busca compartilháveis | URL (`useSearchParams`) |
| Local de página | `useState` (página ou controller) |
| Formulário | React Hook Form |

- Estado derivado é calculado, não armazenado. Toda operação assíncrona trata **loading, erro e vazio**.

## Testes
- **Todo teste fica em `src/test/`**, espelhando `src/`; o Vitest só procura lá (`vite.config.ts › test.include`).
- Imports e `vi.mock` sempre por `@/`. API do Vitest = API do Jest com `vi` no lugar de `jest` (`vi.fn`, `vi.mock`, `vi.mocked`, `vi.spyOn`); `globals: true`.
- Apoio compartilhado em `src/test/support/` (`renderWithProviders`, `QueryWrapper`, `resetSession`).
- Nome em português: `deve listar pets em ordem alfabética`.
- Sem rede: mockar repository/datasource ou trocar `httpClient.defaults.adapter`.
- Consultas do RTL por papel e nome acessível (`getByRole('button', { name: 'Salvar' })`); `getByTestId` só em último caso. Interação com `userEvent` (não `fireEvent`).
- `service`: regras e bordas · `controller`: estados e ações com queries mockadas · `store`: estado inicial e ações · `repository`: mapeamento DTO → model · `presentation`: estados (loading/erro/vazio/dados) e interação principal com controller mockado · `navigation`: guarda por sessão.
- **Teste de regressão prova o bug:** falha no código antigo (conferido numa cópia, nunca alterando o repositório) e passa no novo. Isso vale para **cada** teste novo de correção: o QA da WEB-003 reprovou testes de refetch com falha que passavam também no código antigo.
- APIs do navegador que o jsdom não tem ficam com stub em `vitest.setup.ts`: `URL.createObjectURL`/`revokeObjectURL` (prévia de foto) e `HTMLDialogElement.showModal`/`close`. `navigator.locks` não tem stub: sem ele o `withSessionLock` roda direto (teste que precisa de exclusão entre abas mocka o lock).

## Acessibilidade (WCAG 2.2 AA)
- HTML semântico primeiro: `<button>` para ação, `<a>`/`NavLink` para navegação, `<table>` com `<th scope>` para dados tabulares, `<label htmlFor>` em todo campo.
- Uma `<h1>` por página (o `Page` cuida); hierarquia de títulos sem pular nível.
- Todo interativo alcançável e operável por teclado, com foco visível (`:focus-visible` global).
- Erros de campo ligados por `aria-describedby` + `aria-invalid`; erro geral do formulário com `role="alert"`.
- Mudanças assíncronas relevantes anunciadas (`role="status"`/`aria-live="polite"`).
- Ícones decorativos com `aria-hidden`; botão só com ícone tem `aria-label`.
- Contraste AA (os tokens já atendem); não depender só de cor.
- Modais/diálogos: `<dialog>` nativo ou foco preso e devolvido ao fechar, `Esc` fecha.

## Serviços externos (porta + adaptador)

Regra em [arquitetura.md](arquitetura.md#serviços-externos-porta-adaptador-e-injeção). Formato:

```ts
// src/shared/error-reporter/error-reporter.ts — porta, fachada e noop (sem SDK)
export interface ErrorReporter { recordError(error: unknown, context?: ErrorContext): void; setUser(id: string | null): void }
const noopErrorReporter: ErrorReporter = { recordError: () => {}, setUser: () => {} };
let current: ErrorReporter = noopErrorReporter;
export function registerErrorReporter(adapter: ErrorReporter) { current = adapter; }
export const errorReporter: ErrorReporter = {
  recordError: (error, context) => current.recordError(error, context),
  setUser: (id) => current.setUser(id),
};

// src/app/adapters/sentry-error-reporter.ts — único arquivo que importa '@sentry/react'
export const sentryErrorReporter: ErrorReporter = { /* traduz para o SDK; captura e engole falhas do SDK */ };

// src/app/services.ts — raiz de composição (chamada no boot)
export function registerServices() {
  if (appConfig.sentryDsn) registerErrorReporter(sentryErrorReporter);
}
```

- Quem usa importa `errorReporter` de `@/shared/error-reporter/error-reporter`, nunca o adaptador nem o SDK.
- Nos testes, `registerErrorReporter(fake)` (e volta ao `noop` no `afterEach`); `jest.mock`/`vi.mock` do SDK só no teste do adaptador.

## Não fazer
_(erros recorrentes apontados pelo QA viram regra aqui)_
- Colocar teste fora de `src/test/`.
- Importar Axios fora de `datasource/`.
- Chamar React Query, store ou React Router dentro de controller (React Router só na página).
- Duplicar dado de API no Zustand ou em `useState`.
- Usar store sem seletor; query key literal; URL de rota literal fora de `paths.ts`.
- Importar arquivo interno de outro módulo — nem de `../mobile/`.
- Usar `any`, `@ts-ignore`, cor/espaçamento fora dos tokens.
- Regra de negócio dentro de componente.
- `div`/`span` clicável no lugar de `button`/`a`.
- Criar pasta opcional vazia "para o futuro".
- Inventar campo/rota que não está no contrato do backend.
- Guardar access token em `localStorage`/`sessionStorage` ou qualquer segredo em `VITE_*`.
- Deixar senha ou código no cache de mutation depois do envio.
- Calcular dinheiro com ponto flutuante.
- Importar SDK de serviço externo fora do seu adaptador em `src/app/adapters/`.
- Escolher ou registrar fornecedor fora de `src/app/services.ts`; expor tipo do SDK numa porta.
