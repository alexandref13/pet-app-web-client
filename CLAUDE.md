# Pet App — Web-client (site do cliente)

Site do **cliente** (tutor do pet) do Pet App, em React 19 + Vite + TypeScript. É o irmão web do app `../mobile/`: **mesmas telas e regras do mobile**, com a **mesma base de código do dashboard** `../web/` (copiada na `WC-001`: Axios, React Query, Zustand, React Hook Form, React Router, CSS Modules + tokens, Vitest). Mobile-first, já responsivo até desktop. O backend é um projeto separado em `../backend/`.

## Antes de qualquer task
- Carregue as skills `ctx-projeto`, `ctx-stack`, `ctx-convencoes` e `ctx-dominio` (índice em `.claude/skills/INDEX.md`).
- Padrões ficam em `docs/` (fonte da verdade). Comece por `docs/README.md`. Backlog em `tasks/BACKLOG.md`.

## Fluxo de agentes
Toda feature segue `docs/fluxo-de-trabalho.md`:
1. `spec-writer` → `docs/specs/<ID>-<slug>.md`
2. `implementer` → código + testes
3. `qa` → `docs/qa/<ID>-qa.md` (APPROVED/REJECTED; loop com o implementer, máx. 3 voltas)
4. `spec-writer` (modo curadoria) → atualiza `.claude/skills/ctx-*`

Use a skill `nova-feature` para rodar o fluxo completo. IDs: `WC-<n>`.

## Regras
- **Todo teste fica em `src/test/`**, espelhando `src/` (nunca ao lado do arquivo).
- **Tasks (`tasks/`), specs (`docs/specs/`) e relatórios de QA (`docs/qa/`) em inglês.**
- Código (identificadores, arquivos) em inglês; **comentários no código podem ser em português**.
- Textos de UI em português; `docs/` de padrões em português.
- Nunca commitar sem aprovação do usuário.
- `docs/` só muda por decisão humana; skills `ctx-*` são atualizadas na curadoria.
- Não alterar nada em `../backend/`, `../mobile/` nem `../web/`. Contrato da API vem de `../backend/docs/api/` (somente leitura). O mobile é a **referência de comportamento** e o dashboard a **referência de código**; nenhum dos dois é dependência.
- **Visual:** o design (`../design/web-client-v1/`) está em validação no Figma. Não aplicar sem pedido do usuário; até lá, estilos neutros com os tokens herdados.

## Comandos
`yarn dev` (http://localhost:5174, proxy `/api` → backend) · `yarn lint` · `yarn typecheck` · `yarn test` · `yarn build`
