---
name: ctx-convencoes-qa
description: Erros recorrentes do QA herdados do dashboard (WEB-002…020) e válidos no web-client em regras de "Não fazer" — teste vazio, foco que some, CSS que o jsdom não vê, frescor/GET em voo, 403, lazy fora do boundary. Carregue junto com ctx-convencoes ao implementar, revisar ou fazer QA de código web.
---

# Erros recorrentes do QA (web)

Relatórios por task em `docs/qa/<ID>-qa.md`. Padrões em `ctx-convencoes`.

## Testes vazios
- Regressão que passa no código antigo: prove com mutante numa cópia (o teste tem de aparecer falhando; `sed` que quebra a compilação some e parece verde); remova também a ligação e varie entradas (`resetKey`).
- Fixture com formato real (UUID, hex, 43 chars), nunca `'abc'`; scrubber com casos negativos e em `exception.values`, breadcrumb, `contexts`.
- Clientes de teste já semeiam `/me` e push: teste de carregando/erro tira a semente e afirma que o fetch rodou.
- Valor entregue: igualdade exata (`receivedAt === dataUpdatedAt`), nunca `>=`; `queryByRole('listitem', { name })` nunca acha `<li>` (`grep -rn "queryByRole('listitem', {" src/test` vazio).
- Regra negativa sem sucesso no meio (`429 → 500` seguidos); laço quente = teste que repete o erro e afirma a lista exata de chamadas; janela/limite também no reenvio.
- `staleTime: Infinity` × `'static'` só se distingue com a query em erro.
- Duas mutations ou ações = `it.each`; 422 por campo com um caso por ação (`VALIDATION_ERROR` e `details`).
- "Não toma o foco de novo": recarga ≥ 20 ms; "sem GET em andamento": observadores montados; teste de "Tab" usa `user.tab()`.
- Chunk lazy que falha: 400 ms em `act` + listener de `error`; prove que falha sem o `.catch()`.
- `/// <reference types="node" />` sob `src/` vaza globais: use `node-fs.d.ts` (`tsc -p tsconfig.app.json --listFiles | grep @types/node/` vazio).
- Fila serializada: fake com `putGate`/`putStarted`, senão passa sem a fila. Mapper: `toEqual({ ...toX(base), campo })`.
- Regra de renders por getter: um teste em cada página que a usa.

## Cache
- Sem recarga no sucesso (ou `refetchType: 'none'`) exige `restartInFlight` e teste com GET adiado através da escrita.
- Frescor só com `createQueryClient()` (`createTestClient` tem staleTime 0); escrita parcial mantém a idade (teste T0/T+1/T+4/T+6, além do GET adiado).
- Seed + 404 = não encontrado; "digitado mantido" com resposta diferente do seed e o mesmo nó.
- Não espalhar o resultado do `useQuery`; portão sem `useIsFetching`; "não fica pendente" por mutation.
- Bundle: comparar branch e main em cópias sem `.git` (sha do release do Sentry soma ~52 B).

## Foco e a11y
- Foco nunca vai ao `<body>`: último item excluído, opener ou link que some, `PET_NOT_FOUND`, diálogo aberto durante "verificando"; o mock da recarga devolve o estado final (`[]`).
- Região viva repetida limpa antes; erro de tela com `data` em cache apaga o digitado.
- Fallback de chunk sem `aria-expanded` falso (`aria-disabled`); nome de link com o rótulo dentro do `<a>`.
- Safari não foca no clique: não depender de `document.activeElement`; guarda de envio solta logo após `navigate()` é falha.

## CSS (jsdom não aplica CSS)
- Regra de CSS com peso de AC tem teste que lê o CSS (cabeçalho fixo e `scroll-padding-top`, `.scroll` relative, `overflow-x` do `AgendaNav`, `composes` do `.numeric`, especificidade e ordem dos estados, `> button` na gaveta, `align-items` × reticências).
- Sem valor solto (`px`, `font-weight`, `letter-spacing`, `1px` de visually-hidden); `dialog:modal` com `max-width: 100%`; tom do `StatusBadge` por `toHaveClass`; `font-feature-settings` sem glifo é inútil.

## Erros e camadas
- `@/data/datasource` em controller ou `data/queries`: `grep`; use `hasApiErrorStatus`.
- Corpo `null` → `INVALID_RESPONSE`, nunca `TypeError`; 422 misto não perde campos desconhecidos; lookup por valor de URL com `Object.hasOwn`.
- 403 de permissão primeiro no `catch`, sem invalidar.
- Peça de layout nova: teste da ligação no layout (`AppLayout.test.tsx`).
- Adaptador "nunca lança" com caso que prova; ESLint por `no-restricted-properties` é contornável (`window.navigator.serviceWorker`).
- Resultado tardio depois do desmonte e listener velho: prove por comportamento, não por contagem de `addEventListener`.
- Sessão: `sessionGeneration` antes do `await`; "qualquer envio" limpa erro em todo caminho.
- Nomes renomeados: `grep` nomes velhos em `src/`, README e spec; mudança de comportamento confere o README.
- "Antes" de inventário: teste novo numa cópia da main com o `support` novo; snapshot do QA só leitura, separado das cópias de mutação.
- Herdados do mobile: 422 com `knownFields`, clique duplo com `useRef`, `reset()` em mutation sensível, `Number.isSafeInteger` em dinheiro.

## Em aberto (🟡/🟢)
- Caminho de teste de componente sem a pasta (`team` plano × `products`); foco movido pelo usuário durante recarga lenta ainda é tomado; lista de profissionais não invalidada no "não encontrado"; `composes` errado só o build pega; VoiceOver real pendente; `clearNotice` sem uso em `use-delete-block.ts`.
