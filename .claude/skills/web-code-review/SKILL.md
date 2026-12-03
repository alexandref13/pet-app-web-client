---
name: web-code-review
description: Checklist de revisão de código do Pet App Web (React + TypeScript + Vite) — correção, arquitetura em camadas igual ao mobile, React Query, Zustand, React Hook Form, React Router, estilos com tokens, segurança no navegador, performance, acessibilidade e testes, com severidade e comandos de varredura. Use ao revisar qualquer diff do web; combine com ctx-convencoes e web-a11y.
---

# Revisão de código — web

Severidade: 🔴 bloqueante · 🟡 importante · 🟢 sugestão (mesma escala do agente `qa`).

## 1. Correção
- 🔴 Critério de aceite do spec não atendido; regressão em fluxo existente.
- 🔴 Estado assíncrono sem loading/erro/vazio; erro engolido sem mensagem.
- 🔴 Efeito sem cleanup (timer, listener, `subscribe`) ou com dependências erradas.
- 🟡 Condição de corrida: resposta velha sobrescrevendo nova (use as keys do React Query, não `useEffect` + `fetch`).

## 2. Arquitetura (igual ao mobile)
- 🔴 Axios fora de `data/datasource/`; DTO fora de `data/`; controller importando repository/datasource.
- 🔴 React Query/store chamados direto na página; React Router dentro de controller.
- 🔴 Import de arquivo interno de outro módulo (ou de `../mobile/`).
- 🟡 Regra de negócio em componente (deveria estar em `service/`); formatação no JSX (deveria vir pronta do service/controller).
- 🟡 Pasta opcional vazia; componente usado por 2+ módulos fora de `src/shared/`.

## 3. Dados e estado
- 🔴 Dado da API copiado para `useState`/Zustand.
- 🔴 Query key literal fora da factory; mutation sem invalidar o que mudou.
- 🔴 Senha/código nas `variables` de mutation após o envio (falta `reset()`).
- 🟡 Store sem seletor; objeto sem `useShallow`.
- 🟡 Filtro/página que deveria estar na URL guardado só em `useState`.

## 4. Formulários
- 🔴 Validação duplicada ou divergente do backend; 422 não aplicado nos campos.
- 🔴 Clique duplo envia duas vezes.
- 🟡 `<form>` sem `noValidate` misturando validação nativa com a do RHF.

## 5. Rotas
- 🔴 Página autenticada acessível sem sessão; rota nova fora de `paths.ts`.
- 🟡 `navigate` em vez de `Link` para navegação simples; falta `replace` em redirecionamento.

## 6. Segurança no navegador
- 🔴 Access token persistido (`localStorage`/`sessionStorage`/cookie legível); segredo em `VITE_*`.
- 🔴 `dangerouslySetInnerHTML` com conteúdo da API ou do usuário.
- 🔴 URL vinda da API usada em `href` sem checar protocolo (`javascript:`).
- 🟡 Dados pessoais em query string ou em `console`.

## 7. Estilos
- 🔴 Hex/px soltos em `.module.css` (fora de `tokens.css`).
- 🟡 Estilo inline estático; CSS global novo fora de `global.css`.

## 8. Performance
- 🟡 Lista longa sem paginação; re-render de tabela inteira por digitação (estado no lugar errado).
- 🟢 `useMemo`/`useCallback` só com motivo medido (o React Compiler/lint ajuda).
- 🟢 Rota pesada candidata a `lazy()` quando o bundle passar de ~500 kB.

## 9. Acessibilidade
- 🔴 Interativo sem nome ou inalcançável por teclado; `div` clicável; campo sem `label`.
- 🟡 Erro de campo sem `aria-describedby`/`aria-invalid`; resultado assíncrono não anunciado. Detalhes na skill `web-a11y`.

## 10. Testes
- 🔴 Regra nova sem teste; teste fora de `src/test/`; teste acessando a rede.
- 🔴 Bug corrigido sem teste de regressão provado contra o código antigo.
- 🟡 Consulta por `testId`/classe quando existe papel/nome; `fireEvent` no lugar de `userEvent`.

## Varreduras rápidas
```bash
grep -rn "from 'axios'" src --include='*.ts' --include='*.tsx' | grep -v "data/datasource\|src/test"
grep -rnE "#[0-9a-fA-F]{3,6}\b" src --include='*.module.css'
grep -rn "localStorage\|sessionStorage" src --include='*.ts' --include='*.tsx' | grep -v "src/test\|token-storage"
grep -rn "dangerouslySetInnerHTML\|console\.log\|@ts-ignore\|: any\b" src
grep -rn "useQuery\|useMutation\|useSessionStore" src/modules/*/presentation
find src -name "*.test.*" -not -path "src/test/*"
```
