# Índice do contexto — Pet App Web-client (site do cliente)
Uma linha por skill: nome · o que cobre · quando ler. Regras de leitura e limites: `manter-contexto`.

## Base
- `ctx-projeto` · objetivo, estrutura de `src/`, comandos yarn, porta 5174, proxy /api, o que veio do dashboard e do mobile · sempre
- `ctx-stack` · versões e pegadinhas (Vite, React Query, RHF, Router, Vitest/jsdom) · ao testar ou trocar dependência
- `ctx-convencoes` · arquivos de referência, RHF, controller, query/mutation, cache, foco, Dialog · sempre (spec, implementer, QA)
- `ctx-convencoes-qa` · erros recorrentes do QA em regras de "Não fazer" · implementer e QA
- `ctx-dominio` · cliente (tutor), conta, e-mail, pets, agendamento, erros do backend · spec; QA para casos de borda

## Features
- `ctx-feature-auth-session` · entrar, criar conta, confirmar e-mail, sessão, /me, abas
- `ctx-feature-error-monitoring` · Sentry, scrub de PII, source maps
- `ctx-feature-layout-theme` · casca do site (cabeçalho, rodapé, tab bar sticky), design v1 só claro, tokens, breakpoints, Page/AuthCard, ícones

## Arquivos de apoio
- `PENDENTES.md` · fila de aprendizados ainda não consolidados (spec lê; `/curadoria` esvazia)
- `CHANGELOG.md` · data · task · skill alterada · resumo
