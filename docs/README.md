# Documentação — Pet App Web-client (site do cliente)

Fonte da verdade para **padrões do web-client** (herdados do dashboard `../web`, com as telas e regras do mobile). Humanos e agentes seguem o que está aqui.

| Documento | Para quê |
|---|---|
| [fluxo-de-trabalho.md](fluxo-de-trabalho.md) | Como uma feature anda: spec → implementação → QA |
| [arquitetura.md](arquitetura.md) | Stack, camadas, pastas e responsabilidades |
| [padrao-de-codigo.md](padrao-de-codigo.md) | Nomes, React Query, Zustand, formulários, tipagem, estilos, testes, acessibilidade, o que não fazer |
| [definicao-de-pronto.md](definicao-de-pronto.md) | Checklist para considerar uma task concluída |
| [templates/](templates/) | Modelos de spec e de relatório de QA |
| [specs/](specs/) | Specs das features (`<ID>-<slug>.md`) |
| [qa/](qa/) | Relatórios de QA (`<ID>-qa.md`) |

## Docs × skills de contexto

- **`docs/`** = regras e padrões (o que *deve* ser). Mudam por decisão do time.
- **`.claude/skills/ctx-*`** = conhecimento vivo para a IA (o que *é*: stack, domínio, estado atual). Atualizadas ao fim de cada task.
- As skills **apontam** para os docs em vez de copiá-los. Se houver conflito, `docs/` vence e a skill deve ser corrigida.

## Relação com os outros projetos

- **Backend** (`../backend/`): dono do contrato da API em `../backend/docs/api/`. O web **só lê**. Se faltar algo, o spec registra em *Blocking questions* e a mudança vira task `API-<n>` no backend.
- **Mobile** (`../mobile/`): mesma stack e mesma arquitetura. Quando um problema já foi resolvido lá (sessão, erros, formulários, React Query), **leia a solução do mobile e siga o mesmo desenho** — mas nunca importe nem altere arquivos de `../mobile/`.
