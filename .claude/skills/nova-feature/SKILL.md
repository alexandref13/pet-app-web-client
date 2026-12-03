---
name: nova-feature
description: Orquestra uma task do Pet App Web-client (site do cliente) pelos 3 agentes — spec-writer → implementer → qa (loop até aprovar) → curadoria do contexto → resumo para revisão humana. Use quando o usuário pedir para implementar uma feature do web-client ou rodar /nova-feature <ID> <descrição>.
---

# Nova feature (web)

Entrada: ID (`WC-<n>`) e descrição da task (ou caminho de um .md em `tasks/`). Sem ID, use o próximo número livre em `docs/specs/`.

**Modelos** (passe `model` explícito em cada chamada): `spec-writer` em Opus; `implementer` em Opus; `qa` em Sonnet; `qa` em Opus só na última volta de task de **risco alto** (migração/schema, autenticação/autorização, pagamento, dados pessoais, mudança incompatível de contrato).

**Modo rápido** (`--rapido`, ou task de até ~40 linhas num só módulo, sem nada de risco alto): pule o `spec-writer`; chame o `implementer` com `MODO RÁPIDO` e o caminho da task; `qa` usa a task como spec. Se o implementer tocar mais de ~8 arquivos ou mudar contrato/schema, trate como risco alto na revisão.

**Economia do orquestrador:** não leia specs, diffs nem relatórios inteiros; use as respostas curtas dos agentes e passe caminhos, não conteúdo colado.

Onde `docs/fluxo-de-trabalho.md` divergir deste resumo em nº de voltas e curadoria, vale este (decisão do usuário em 2026-11-29), até o humano atualizar `docs/`.

Siga `docs/fluxo-de-trabalho.md`:

1. **Spec** — chame o agente `spec-writer` (MODO SPEC) com o ID e a task.
   - Se o spec tiver *Blocking questions*, **pare** e pergunte ao usuário (ex.: endpoint ou papel de acesso ainda não existe → sugerir task `API-<n>` no backend).
2. **Implementação** — chame `implementer` com o caminho do spec.
3. **QA** — chame `qa` com o caminho do spec e o ID.
4. **Loop** — se REJECTED, chame `implementer` passando `docs/qa/<ID>-qa.md` (corrigir só os itens 🔴/🟡), depois `qa` de novo em **verificação dirigida** ("Rodada 2: verifique só os itens anteriores e o diff novo"). **Máximo 2 voltas**; depois pare e reporte as 🔴 restantes como pendências para o humano.
5. **Fila de aprendizados** (sem curadoria por task) — anexe os *Learnings for context* do implementer e do QA em `.claude/skills/PENDENTES.md` (`## <ID> · <data> · <status>`, 1 linha cada, com caminho, sem duplicar). No fim da rodada (ou com mais de ~40 itens na fila), rode `/curadoria` (`spec-writer` em MODO CURADORIA, em lote, `model: sonnet`).
6. **Resumo para o humano**: spec, relatório de QA e número de voltas · arquivos alterados · itens anexados ao `PENDENTES.md` · propostas para `docs/` · **não faça commit**; pergunte ao usuário.
