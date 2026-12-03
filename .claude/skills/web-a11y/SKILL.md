---
name: web-a11y
description: Regras de acessibilidade (WCAG 2.2 AA) para páginas React do Pet App Web — HTML semântico, nomes acessíveis, teclado e foco, formulários com erros ligados, tabelas, live regions, loaders, diálogos, imagens, contraste e como testar com Testing Library e no navegador. Use ao implementar ou revisar qualquer página ou componente web.
---

# Acessibilidade — web

Regras normativas em `docs/padrao-de-codigo.md` § Acessibilidade. Aqui, **como fazer e como conferir**.

## Semântica primeiro
| Precisa de | Use | Evite |
|---|---|---|
| Ação | `<button type="button">` / `Button` | `div onClick`, `a` sem `href` |
| Navegar | `NavLink`/`Link` (`<a href>`) | `button` com `navigate()` para trocar de página |
| Enviar formulário | `<form onSubmit noValidate>` + `Button type="submit"` | `onClick` no botão sem form |
| Dados tabulares | `<table>` + `<caption>` (ou `aria-label`) + `<th scope="col">` | grid de `div` |
| Regiões | `header`, `nav aria-label`, `main`, `aside`, `section aria-labelledby` | `div` genérica para tudo |
| Título da página | `Page` (`<h1>` único) e `h2`/`h3` abaixo | pular nível de título |

## Nomes acessíveis
- Todo controle tem nome: texto visível, `<label htmlFor>` ou `aria-label` (só se não houver texto visível).
- Botão só com ícone: `aria-label="Excluir pet Rex"`; ícone com `aria-hidden="true"`.
- Links com destino claro fora de contexto ("Ver detalhes de Rex", não "clique aqui").
- Imagem informativa: `alt` descritivo (`Foto de Rex`); decorativa: `alt=""`.

## Teclado e foco
- Tudo que o mouse faz, o teclado faz (Tab, Shift+Tab, Enter, Espaço, Esc em diálogos e menus).
- Foco sempre visível (`:focus-visible` global em `global.css`; não remova `outline` sem substituto).
- Ordem de foco = ordem visual; nada de `tabIndex` > 0.
- Ao trocar de rota, o foco vai para o conteúdo (`<main tabIndex={-1}>` + link "Pular para o conteúdo" do `AppLayout`).
- Diálogo: foco entra no diálogo, fica preso nele, `Esc` fecha e o foco volta ao botão que abriu (prefira `<dialog>` nativo com `showModal()`).

## Formulários
- `<label htmlFor={id}>` em todo campo; obrigatório indicado em texto (não só `*` ou cor).
- Erro de campo: texto abaixo do campo com `id`, ligado por `aria-describedby`, e `aria-invalid="true"` no input.
- Submit inválido: foco no primeiro campo com erro (`shouldFocusError` do RHF) e resumo com `role="alert"` quando houver erro geral (API).
- Botão de envio com `isLoading` (`aria-busy`) e desabilitado durante o envio.
- Campos de senha com `autoComplete="current-password"`/`"new-password"`; e-mail com `type="email" autoComplete="email"`.

## Estados assíncronos
- Carregando: `Loading` (`role="status"`, texto visível).
- Erro: `ErrorState` (`role="alert"`) com ação de tentar de novo.
- Resultado de busca/filtro, item salvo/excluído: anúncio em `role="status"` (`aria-live="polite"`) — "12 produtos encontrados", "Pet excluído".
- Não anunciar a cada tecla digitada: anuncie o resultado aplicado.

## Visual
- Contraste AA: texto normal ≥ 4.5:1, texto grande e bordas de controle ≥ 3:1 (os tokens já atendem — não crie cor fora deles).
- Não comunicar só por cor (status com texto ou ícone + texto).
- Alvo de clique ≥ 24×24 px (o tema usa 44 px: `--touch-target`).
- Respeitar `prefers-reduced-motion` (já no `global.css`).
- Zoom de 200% sem perder conteúdo nem rolagem horizontal da página inteira.

## Como testar
- **Testing Library:** consulte por papel e nome (`getByRole('button', { name: 'Salvar' })`, `getByRole('heading', { level: 1 })`, `getByRole('status')`, `getByRole('navigation', { name: 'Menu principal' })`). Se não dá para achar por papel, provavelmente a semântica está errada.
- `userEvent.tab()` para conferir ordem de foco; `expect(el).toHaveFocus()`.
- `toHaveAttribute('aria-current', 'page')`, `toHaveAttribute('aria-invalid', 'true')`, `toHaveAccessibleDescription(...)` (jest-dom).
- **Navegador (QA):** percorrer a feature só com teclado; conferir foco visível; leitura com VoiceOver (macOS: Cmd+F5) nos fluxos novos; zoom 200%.
