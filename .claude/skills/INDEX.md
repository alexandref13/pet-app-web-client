# Índice do contexto — Pet App Web-client (site do cliente)
Uma linha por skill: nome · o que cobre · quando ler. Regras de leitura e limites: `manter-contexto`.

## Base
- `ctx-projeto` · objetivo, estrutura de `src/`, comandos yarn, porta 5174, teto de JS, estado da paridade · sempre
- `ctx-stack` · versões e pegadinhas (Vite, React Query, RHF 7.92, Router, Vitest/jsdom) · ao testar ou trocar dependência
- `ctx-convencoes` · referências, RHF, controller, query/mutation, cache, `src/data`, rotas lazy, orçamento de requisições, foco, Dialog · sempre
- `ctx-convencoes-qa` · erros recorrentes do QA em regras de "Não fazer" · implementer e QA
- `ctx-dominio` · cliente, conta, e-mail, pets, agendamento, erros do backend, casos de borda · spec; QA

## Features (mapa de módulos)
- `ctx-feature-guest-mode` · visitante, árvore de rotas, GuestOnly/RequireAccount, useAccountGate, caminho de volta (RETURNABLE_PATTERNS), useRouteNotice · rota nova ou ação que pede login
- `ctx-feature-auth-session` · `modules/auth`: entrar, criar conta, confirmar e-mail, recuperar senha, OtpField, sessão, abas · login/cadastro/código
- `ctx-feature-account` · `modules/account`: perfil, foto, senha, e-mail, endereços; checklist de requisitos · conta ou pendência antes de agendar
- `ctx-feature-pets` · `modules/pets` e dados de pets em `src/data` · CRUD de pets, lista de pets em outra tela
- `ctx-feature-stores` · `modules/stores`: Explorar, perfil da loja, busca do cabeçalho · lojas e link "Agendar"
- `ctx-feature-booking-appointments` · `modules/appointments`: agendar em 3 passos, rascunho, confirmar, Agenda, detalhe, cancelar · agendamento
- `ctx-feature-home` · `modules/home`: Início, vitrine, AccountSections lazy, orçamento de JS · Início ou bundle
- `ctx-feature-layout-theme` · casca (cabeçalho, rodapé, tab bar, layout focado), design v1 claro, tokens, breakpoints, Page · CSS e layout
- `ctx-feature-error-monitoring` · Sentry, scrub de PII, source maps

## Arquivos de apoio
- `PENDENTES.md` · fila de aprendizados ainda não consolidados (spec lê; `/curadoria` esvazia)
- `CHANGELOG.md` · data · task · skill alterada · resumo
