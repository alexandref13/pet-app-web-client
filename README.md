# Pet App — Web-client (site do cliente)

Site do cliente do Pet App em React + Vite + TypeScript: as telas e regras do app mobile, com a mesma base de código do dashboard (`../web`). Mobile-first. O visual do design (`../design/web-client-v1`) ainda não foi aplicado.

## Rodando

```bash
cp .env.example .env   # opcional: os padrões já funcionam em dev
yarn install
yarn dev            # http://localhost:5174 (5173 é o dashboard)
```

O backend (`../backend`) precisa estar em `http://localhost:8080` (ou em `DEV_BACKEND_URL`). Em dev, o navegador chama `/api` e o Vite repassa para o backend — o backend não tem CORS.

## Scripts

| Script | O que faz |
|---|---|
| `yarn dev` | Servidor de desenvolvimento |
| `yarn lint` | ESLint |
| `yarn typecheck` | TypeScript (`tsc -b --noEmit`) |
| `yarn test` | Vitest (testes em `src/test/`) |
| `yarn build` | Build de produção em `dist/` (termina conferindo que não há source map público) |
| `yarn fonts:copy` | Copia as fontes Inter e a licença do pacote para `src/shared/theme/fonts/` (fora do build; ver § Licenças) |

## Monitoramento de erros (Sentry)

Falhas que quebram o site (página ou chunk que não carrega, erro de renderização fora do boundary, erros e rejeições não tratados, falhas inesperadas do React Query: rede, timeout, 5xx, resposta fora do contrato) vão para o Sentry com stack trace legível. **Nunca** vão: erros 4xx (estados tratados pela tela), dados pessoais (e-mail, telefone, senha, tokens são mascarados; do usuário só o UUID da conta), query string, corpo de requisição, cookies, Session Replay ou tracing. Nada muda na interface.

O serviço entra atrás de uma porta (`src/shared/error-reporter/`) e o adaptador do Sentry (`src/app/adapters/sentry-error-reporter.ts`) é escolhido em `src/app/services.ts`. Sem DSN, ou fora de build de produção (`yarn dev`, testes), o monitoramento fica desligado e o SDK nem é baixado. Ligado, o SDK carrega depois da primeira renderização, em chunk próprio.

| Variável | Onde | Obrigatória | Observação |
|---|---|---|---|
| `VITE_SENTRY_DSN` | ambiente do build | não | vazia ou ausente = desligado (o DSN é público por definição) |
| `VITE_SENTRY_ENVIRONMENT` | ambiente do build | não | padrão `production`; ex.: `staging` |
| `SENTRY_AUTH_TOKEN` | só CI/release, nunca commitar | não | escopo `project:releases`; liga o envio dos source maps |
| `SENTRY_ORG` | CI/release | se houver token | slug da organização; token sem org faz o build falhar |
| `SENTRY_PROJECT` | CI/release | não | padrão `pet-app-web-client` |
| `SENTRY_RELEASE` | CI/release | não | padrão `pet-app-web-client@<sha do git>` |

**Source maps:** sem `SENTRY_AUTH_TOKEN` o build não gera mapas. Com token, gera mapas ocultos, envia ao Sentry (release `pet-app-web-client@<sha>`) e apaga de `dist/`; se o envio falhar, o build falha. Em qualquer caso `scripts/assert-no-source-maps.mjs` roda no fim do `yarn build` e reprova se sobrar `*.map` ou `sourceMappingURL` em `dist/`.

**Configuração manual (uma vez):**
1. Na mesma conta gratuita do Sentry da API, crie o projeto `pet-app-web-client` (plataforma React).
2. Coloque o DSN em `VITE_SENTRY_DSN` no ambiente do build. Crie um auth token com escopo `project:releases` e defina `SENTRY_AUTH_TOKEN` e `SENTRY_ORG` só no CI/release; nunca commite.
3. Em Project Settings → Security & Privacy: mantenha "Data Scrubber" e "Use Default Scrubbers" ligados e ative "Prevent Storing of IP Addresses".
4. Em Alerts: regra "new issue" → e-mail (com spike protection, como no projeto da API).
5. Teste de fumaça: `VITE_SENTRY_DSN=… yarn build && yarn preview`, entre no site e, no DevTools, rode `setTimeout(() => { throw new Error('WC smoke') })`. Em poucos minutos a issue aparece em `pet-app-web-client` com ambiente e release, sem breadcrumbs além de navegação e sem query string. Repita depois de um cadastro: nem e-mail, nem telefone, nem senha podem aparecer no JSON do evento.

## Licenças (fonte e ícones)

- **Fonte Inter** (SIL Open Font License 1.1): pacote `@fontsource-variable/inter` (devDependency, versão exata em `package.json`). Os arquivos `inter-latin-wght-normal.woff2` e `inter-latin-ext-wght-normal.woff2` e a licença (`OFL.txt`) são copiados do pacote para `src/shared/theme/fonts/` por `yarn fonts:copy` e ficam versionados: o build nunca lê o pacote nem a rede. Para atualizar a versão: `yarn install -D --save-exact @fontsource-variable/inter@<versão>`, `yarn fonts:copy` e commitar os arquivos. Texto da licença: `src/shared/theme/fonts/OFL.txt`.
- **Ícones** (`src/shared/components/Icon/`): componentes SVG locais (sem pacote nem fonte de ícones) com traçados adaptados do [Lucide](https://lucide.dev) (licença ISC). Aviso: *Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022. Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear in all copies.* Alguns traçados foram simplificados ou redesenhados no mesmo estilo (grade de 24 px, traço de 2 px).

## Documentação

Padrões, arquitetura e fluxo de trabalho com agentes em [docs/](docs/README.md). Instruções para o Claude Code em [CLAUDE.md](CLAUDE.md).
