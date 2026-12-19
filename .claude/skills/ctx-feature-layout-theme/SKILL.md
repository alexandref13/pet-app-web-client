---
name: ctx-feature-layout-theme
description: Casca do site do cliente com o design v1 aplicado (WC-001, WC-014) — SiteLayout mobile-first (SiteHeader, SiteNav em tab bar sticky < 768 e links ≥ 768, SiteFooter ≥ 768, Sair com confirmação), breakpoints 768/1024/1200, tema só claro, tokens (primary-fg, border-strong), Page (hero, titleVisuallyHidden), AuthCard, ícones, guardas de CSS/contraste/light-only.
---

# Casca, tema e tokens (web-client)

Tokens vindos do dashboard (`../web`, WEB-018) com os valores do design v1 (`../design/web-client-v1/`, THEMES["claro"]). **Só tema claro**: sem `data-theme`, sem `prefers-color-scheme`, sem ThemeControl nem `ui-preferences` (removidos na WC-014).

## Comportamento
- `SiteLayout`: link "Pular para o conteúdo", `SiteHeader` (sticky), `<main id="main-content">`, `SiteFooter`, `SiteNav placement="tabs"` por último.
- `SiteHeader`: marca → Início, `SiteNav placement="header"` (links ≥ 768; ≥ 1024 rótulo da Conta e busca), Sair com `ConfirmDialog` (só ícone < 1024).
- A busca do cabeçalho é um formulário real (`src/navigation/ExploreSearchForm`, `?busca=`), oculta em `/` e `/explorar`; visitante vê "Entrar" (`ctx-feature-guest-mode`, `ctx-feature-stores`).
- `SiteFooter` só ≥ 768: marca, frase, links Agenda/Pets/Conta (`FOOTER_PATHS`; só rotas existentes) e ano.
- As 5 abas do mobile (`nav-items.ts`): Início, Explorar, Agenda, Pets, Conta. Os dois menus ficam no DOM; o CSS esconde um deles por breakpoint (`display: none`).
- Tab bar é `position: sticky; bottom: 0`, último filho de `.layout` (`min-height: 100dvh`) e usa `safe-area-inset-bottom`. Não pôr `overflow` em html/body/#root/.layout nem `padding-bottom` fixo.
- `Page`: `<h1>`, título da aba, props `titleVisuallyHidden` e `hero`. `AuthCard` (páginas sem sessão) renderiza o próprio h1 + `useDocumentTitle` e tem `footerLabel`.
- Todas as abas têm páginas reais (`PlaceholderPage` foi removido na WC-007). `Page` aceita `breadcrumb` e `actionsPlacement: 'end' | 'start'`.
- Agendar logado < 768: layout focado (`useMatch(paths.booking)` + `.focused`) esconde header e tab bar (`ctx-feature-booking-appointments`).
- `<header>` do `Page` também tem papel `banner` no jsdom (usar o 1º em testes).

## Arquivos
- `src/navigation/SiteLayout/{SiteLayout,SiteHeader,SiteNav,SiteFooter,SignOutAction,nav-icons,layout-texts}` (+ `.module.css`), `src/navigation/nav-items.ts`, `src/navigation/ExploreSearchForm/`.
- `src/shared/theme/{tokens.css,global.css,breakpoints.ts,fonts.css}`, `src/shared/components/{Icon,Page}`, `src/modules/auth/presentation/components/AuthCard/AuthCard.tsx`.
- Testes: `src/test/navigation/SiteLayout/`, `src/test/shared/theme/{contrast,css-guard,fonts,light-only,image-sizes}.test.ts`, `src/test/support/contrast.ts`.

## Regras para código novo
- Mobile-first: CSS padrão é o do celular; cresce com `@media (min-width: 768px | 1024px | 1200px)`. `css-guard.test.ts` reprova cor solta, `var()` indefinida e `@media` fora dos cortes (aceita também 767.98, 1023.98 e 1199.98).
- Só tokens semânticos; cor nova com par em `contrast.test.ts`. `parseTokenBlocks` (`contrast.ts`) lê o `:root` principal primeiro e trata `:root` dentro de `@media` como bloco à parte.
- Texto laranja usa `--color-primary-fg` (`--color-primary` é só fundo de ação). Ajustes de contraste sobre o design: danger `#B42318` e `--color-border-strong` `#858B97` (os do design reprovam AA).
- Ícones só em `Icon/icons.tsx` (`makeIcon`, `aria-hidden`).
- Tema escuro futuro: redefinir só os semânticos num bloco próprio e reescrever `light-only.test.ts`.

## Testes
- Vitest usa `css.modules.classNameStrategy: 'non-scoped'` (`vite.config.ts`): `toHaveClass` com a classe real funciona.

## Pendências
- BottomSheet virou `Dialog variant="sheet"` (WC-016). Cabeçalho conferido a 320/768/1024 no navegador (WC-016).

## Histórico
- WC-001 (2026-12-03): casca mobile-first herdada do dashboard, tema Sistema/Claro/Escuro.
- WC-014 (2026-12-15): design v1 aplicado, só claro, tab bar sticky, SiteHeader/SiteFooter, breakpoints 768/1024/1200, Page hero, AuthCard.
- WC-003/005/007/016 (2026-12-19): busca real no cabeçalho, layout focado do agendamento, `Page` com breadcrumb, Entrar do visitante.
