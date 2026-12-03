# Fluxo de trabalho com agentes — Web

Igual ao mobile: toda feature passa por 3 agentes, nesta ordem. Cada um tem um papel e **não invade o do outro**.

```
 task (texto/issue)
       │
       ▼
 ┌─────────────┐   docs/specs/<ID>-<slug>.md
 │ spec-writer │ ─────────────────────────────┐
 └─────────────┘                              │
       │                                      ▼
       ▼                               ┌─────────────┐
 ┌─────────────┐  código + testes      │     qa      │  docs/qa/<ID>-qa.md
 │ implementer │ ────────────────────► │ (não edita) │ ──► APPROVED / REJECTED
 └─────────────┘ ◄──── correções ───── └─────────────┘
                     (máx. 3 voltas)          │ APPROVED
                                              ▼
                                  curadoria do contexto (spec-writer)
                                  atualiza .claude/skills/ctx-*
```

| Agente | Lê | Escreve | Nunca |
|---|---|---|---|
| `spec-writer` | task, `docs/`, skills `ctx-*`, código, `../backend/docs/api/`, `../mobile/` (referência) | `docs/specs/`, e na curadoria `.claude/skills/ctx-*` | código do app, `../backend/`, `../mobile/` |
| `implementer` | spec, `docs/`, skills `ctx-*` | código do app e testes | spec, docs, skills, `../backend/`, `../mobile/` |
| `qa` | spec, `docs/`, skills `ctx-*`, diff | `docs/qa/` | código do app |

## Passo a passo

1. **Spec** — `spec-writer` lê a task, o contexto, o código, o contrato da API e (quando existir) a solução equivalente no mobile, e escreve `docs/specs/<ID>-<slug>.md` com [templates/spec.md](templates/spec.md). *Blocking questions* (endpoint inexistente, papel/permissão indefinidos) param o fluxo.
2. **Implementação** — `implementer` segue o spec à risca, roda as validações e entrega relatório com *Learnings for context*.
3. **QA** — `qa` confere cada critério de aceite (testes + navegador via `yarn dev`), roda as validações e escreve `docs/qa/<ID>-qa.md` com [templates/qa-report.md](templates/qa-report.md).
4. **Loop** — se REJECTED, as correções 🔴 voltam para o `implementer`. Após 3 voltas, para e escala para o humano.
5. **Curadoria** — com APPROVED, o `spec-writer` em modo curadoria atualiza as skills `ctx-*` (skill `manter-contexto`).
6. **Revisão humana** — commit/PR só com aprovação do usuário.

Atalho: a skill `nova-feature` orquestra todo o fluxo.

## Idioma

Tasks, specs e relatórios de QA em **inglês**. Comentários no código podem ser em português.

## IDs

Formato `WC-<número>` (ex.: `WC-001`). Slug em kebab-case: `WC-002-password-reset`.
Arquivo da task: `tasks/task-wc-<NNN>.md`.
Feature que depende de API nova: primeiro a task `API-<n>` no backend; o spec do web-client cita esse ID. Se a mesma feature existe no mobile, o spec cita o `MOB-<n>` de referência.
