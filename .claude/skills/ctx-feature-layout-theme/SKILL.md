---
name: ctx-feature-layout-theme
description: Casca do site do cliente (WC-001) — SiteLayout mobile-first (cabeçalho com links ≥ 768, barra de abas < 768, Tema, Sair), tema Sistema/Claro/Escuro e tokens herdados do dashboard (WEB-018), ícones, guardas de CSS/contraste. Visual do Figma ainda não aplicado.
---

# Casca, tema e tokens (web-client)

Herdado do dashboard (`../web`, WEB-018: Inter, tema inline, tokens semânticos, guardas). Design-alvo: `../design/web-client-v1/README.md` (em validação; **não aplicar** sem decisão do usuário).

## Comportamento
- `SiteLayout`: link "Pular para o conteúdo", cabeçalho sticky (marca, `<nav aria-label="Menu principal">` ≥ 768, Tema, Sair), `<main id="main-content">`, `<nav aria-label="Abas">` presa embaixo < 768.
- As mesmas 5 abas do mobile (`nav-items.ts`): Início, Explorar, Agenda, Pets, Conta. Os dois menus usam o mesmo `SiteNav`; o CSS esconde um deles com `display: none` (nunca dois anunciados).
- Páginas sem sessão usam `AuthCard` (tem o próprio `<main>`). `Page` dá o `<h1>`, o título da aba e o respiro.
- Abas ainda sem módulo mostram `PlaceholderPage` ("Em breve").

## Arquivos
- `src/navigation/SiteLayout/{SiteLayout,SiteNav,nav-icons,layout-texts}`, `src/navigation/nav-items.ts`.
- `src/shared/theme/{tokens.css,global.css,breakpoints.ts,fonts.css}`, `src/app/ui-preferences/` (só tema), `src/shared/components/{Icon,ThemeControl}`.
- Testes: `src/test/navigation/SiteLayout/`, `src/test/shared/theme/{contrast,css-guard,fonts}.test.ts`, `src/test/html/theme-init-script.test.ts`.

## Regras para código novo
- Mobile-first: CSS padrão é o do celular; cresce com `@media (min-width: 768px | 1024px | 1200px)`. `css-guard.test.ts` reprova cor solta, `var()` indefinida e `@media` fora dos cortes.
- Só tokens semânticos; cor nova nos dois temas + par em `contrast.test.ts`.
- Ícones só em `Icon/icons.tsx` (`makeIcon`, `aria-hidden`); removidos os do lojista; `search` e `user` novos.
- Ao aplicar o design: os nomes dos tokens do Figma já são os de `tokens.css` (só trocar valores: laranja `#CF4508`, Inter).

## Pendências
- Rodapé do site (≥ 768), busca no cabeçalho (≥ 1024), coluna lateral, BottomSheet → Dialog: entram com o design.
- No celular o cabeçalho mostra "Tema" e "Sair" com texto: conferir 320 px quando o design entrar.
