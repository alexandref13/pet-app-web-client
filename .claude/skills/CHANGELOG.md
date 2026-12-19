# Changelog do contexto
Formato: `AAAA-MM-DD · task · skill · resumo`. Versões anteriores das skills: `git log -- .claude/skills/<skill>`.

- 2026-12-03 · WC-001 · todas · projeto criado a partir do dashboard (`../web`): skills do lojista removidas; ctx-projeto, ctx-dominio, auth-session e layout-theme reescritas para o cliente
- 2026-12-15 · WC-014 · ctx-feature-layout-theme · reescrita: design v1 aplicado, só claro, SiteHeader/SiteFooter, tab bar sticky, breakpoints 768/1024/1200, tokens primary-fg/border-strong, Page/AuthCard, testes light-only; description atualizada
- 2026-12-15 · WC-014 · ctx-projeto · sem tema inline nem ui-preferences; estado atualizado
- 2026-12-15 · WC-014 · ctx-convencoes · pegadinha do mock de me-repository
- 2026-12-15 · WC-014 · INDEX · linha do layout-theme
- 2026-12-19 · curadoria WC-002…017 · ctx-feature-guest-mode (nova) · árvore única de rotas, GuestOnly/RequireAccount, gate, caminho de volta, inventário do visitante
- 2026-12-19 · curadoria WC-008 · ctx-feature-pets (nova) · CRUD de pets, dados em `src/data`, `writeFreshPetsList`, SegmentedField, ButtonLink curto
- 2026-12-19 · curadoria WC-006/009/010 · ctx-feature-account (nova) · Conta, e-mail, endereços, checklist de requisitos e retorno
- 2026-12-19 · curadoria WC-003/004/012 · ctx-feature-stores (nova) · Explorar, perfil da loja, busca do cabeçalho
- 2026-12-19 · curadoria WC-005/007/017 · ctx-feature-booking-appointments (nova) · 3 passos, rascunho, `isLeaving`, Agenda, cache de listas
- 2026-12-19 · curadoria WC-012/016 · ctx-feature-home (nova) · Início, AccountSections lazy, orçamento de JS
- 2026-12-19 · curadoria WC-002/011/015 · ctx-feature-auth-session · reescrita: GuestOnly, OTP em caixas, recuperar senha, endereço no cadastro; pendências resolvidas removidas
- 2026-12-19 · curadoria WC-007/016 · ctx-feature-layout-theme · PlaceholderPage removido, busca real, layout focado, Dialog sheet
- 2026-12-19 · curadoria WC-007 · ctx-projeto · estado da paridade, módulos, árvore de rotas única, sem PlaceholderPage; teto de JS
- 2026-12-19 · curadoria WC-011/015 · ctx-stack · RHF 7.92 valida campo desmontado (corrige "não valida"); ESLint sem plugins react; CSS `font:`/`legend`; jsdom `<output>`
- 2026-12-19 · curadoria WC-013 · ctx-convencoes · reescrita: referências reais (pets/home), `src/data`, orçamentos de requisição escritos, seção de permissão do dashboard removida
- 2026-12-19 · curadoria WC-011/005 · ctx-dominio · endereço no cadastro, recuperar senha/trocar e-mail, erros de agendamento/pet, casos de borda
- 2026-12-19 · curadoria · INDEX · mapa de módulos com as 6 skills novas; PENDENTES esvaziado (143 → 3 linhas)
