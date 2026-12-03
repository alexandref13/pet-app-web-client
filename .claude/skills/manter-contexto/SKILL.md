---
name: manter-contexto
description: Regras para ler e atualizar as skills de contexto (ctx-*) do Pet App Web na curadoria em lote (fila `PENDENTES.md`, via `/curadoria`). Use no modo curadoria do spec-writer ou quando o contexto estiver desatualizado.
---

# Manter o contexto

## Onde vai cada coisa
| Tipo de conhecimento | Destino |
|---|---|
| Stack, versões, libs e regras de uso | `ctx-stack` |
| Pastas, comandos, estado atual do projeto | `ctx-projeto` |
| Termos, entidades, regras de negócio | `ctx-dominio` |
| Como o código realmente segue os padrões, arquivos de referência, erros recorrentes | `ctx-convencoes` |
| Específico de uma área (telas, arquivos-chave, decisões, histórico) | `ctx-feature-<nome>` |
| **Regra/padrão do projeto** (o que deve ser) | `docs/` — só por decisão humana; proponha, não edite |

## Regras
1. **Só fatos verificados**, com caminho de arquivo ou ID de task. Incerto → `(a confirmar)`.
2. **Editar > acrescentar.** Consolide em vez de duplicar. Remova o obsoleto.
3. **Não copie `docs/`** — aponte para o arquivo.
4. **Limites rígidos:** cada skill com até ~8 KB e ~150 linhas, cada linha com até ~300 caracteres. Se passar, divida ou comprima, na mesma passada em que editar a skill. Nada de parágrafos narrativos ou trechos de código: aponte o arquivo (`caminho:linha`).
5. `description` cita telas, módulos e termos que aparecem nas tasks (é ela que decide quando a skill carrega).
6. Em `ctx-feature-*`, mantenha a seção `## Histórico` com `- <ID> (AAAA-MM-DD): o que mudou` (1 linha por task, só as últimas 5; resuma as antigas numa linha).
7. Nunca salve segredos, tokens, dados pessoais ou dumps de código.
8. Se a skill contradiz o código, **o código vence**; corrija a skill.

## Índice, fila e leitura seletiva
- `.claude/skills/INDEX.md`: 1 linha por skill (nome · o que cobre · quando ler), até ~3 KB. A curadoria o cria/atualiza.
- `.claude/skills/PENDENTES.md`: fila de aprendizados das tasks ainda não consolidados. O orquestrador anexa `## <ID> · AAAA-MM-DD · <status>` com 1 linha por fato (`[impl]`/`[qa]`, com caminho); a curadoria em lote (`/curadoria`) consolida e esvazia a fila, mantendo só o que não deu para confirmar.
- **Leitura seletiva:** cada agente lê o índice e só as skills do seu papel (ver os agentes). Skill acima do limite (legado) → títulos com `grep -n '^#'` e só as seções úteis.

## Modelo de `ctx-feature-<nome>`
```markdown
---
name: ctx-feature-<nome>
description: Contexto da feature <nome> (telas, estado, dados, regras). Use em tasks que tocam <termos>.
---
# Feature: <nome>
## O que faz
## Arquivos-chave
## Estado e dados
## Decisões
## Histórico
- <ID> (AAAA-MM-DD): ...
```
