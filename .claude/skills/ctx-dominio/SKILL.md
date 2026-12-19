---
name: ctx-dominio
description: Domínio do web-client do Pet App — cliente (tutor), conta (cadastro 202, e-mail a confirmar), pets, lojas, serviços, agendamento (só agendamento no v1), pendências antes de agendar, erros do backend. Carregue em tasks de regra de negócio.
---

# Domínio (web-client)

Fonte: `../backend/docs/api/` (`errors.md`, `auth.md`, `users.md`, `stores.md`, `services.md`, `appointments.md`, `pets.md`) e `../backend/.claude/skills/ctx-dominio`. Comportamento de referência: `../mobile/.claude/skills/ctx-dominio` e `ctx-feature-*` do mobile.

## Quem usa
- Cliente (tutor) com conta própria; qualquer conta entra (lojista também é cliente). O painel do lojista é `../web`.
- Marketplace: várias lojas, cada uma com serviços, horários e profissionais.

## Conta (portado do mobile, MOB-002/029)
- Cadastro `POST /users` → **202 sempre igual** (não revela se o e-mail existe). Logo depois o site faz login com os mesmos dados.
- Login automático com `INVALID_CREDENTIALS` = e-mail já existente → volta a "Entrar" com o e-mail e o aviso genérico; outro erro → "Cadastro recebido. Faça login para continuar."
- Só logo após o cadastro o site abre "Confirmar e-mail" (código recém-enviado, reenvio em 60 s). Login e recarga não perguntam de novo; o Início mostra o atalho enquanto `email_verified` for falso.
- Código: 6 dígitos (espaços removidos, zeros à esquerda mantidos); 5 erros pedem código novo; `429` com `Retry-After` vira a espera do reenvio.
- Telefone obrigatório: DDD + celular `9XXXXXXXX` ou fixo `[2-5]XXXXXXX` (só dígitos). Nome 2–100; senha 6–128 sem aparar; nascimento opcional, no passado.
- Endereço do cadastro é opcional (WC-011): caixa "Adicionar endereço"; desligada envia `address: null`; 422 em `address.*` vai para os campos (`ctx-feature-auth-session`).
- Recuperar senha: e-mail → código (6 dígitos) → nova senha; `reset_token` só em memória, vale até 10 min (`ctx-feature-auth-session`). Trocar e-mail: código novo e sessão nova (`ctx-feature-account`).
- Visitante pode ver Início, Explorar e perfil da loja; agenda, pets, conta e agendar pedem conta (`ctx-feature-guest-mode`).

## Agendamento (regras no mobile; fluxo no web em `ctx-feature-booking-appointments`)
- Fluxo: loja → serviço → pet e profissional → data e horário → confirmar (3 passos); pendências da conta num checklist único (`ACCOUNT_REQUIREMENTS_NOT_MET` devolve tudo de uma vez; `ctx-feature-account`).
- Porte do pet × portes aceitos do serviço (`PET_SIZE_NOT_ACCEPTED`); conflito de horário do pet (`PET_SCHEDULE_CONFLICT`, 409); horário tomado (`SLOT_UNAVAILABLE`, 409); `PROFESSIONAL_NOT_FOUND`. Sem Idempotency-Key no agendamento (só pedidos).
- Cancelar só agendamento `SCHEDULED` futuro; status desconhecido do backend vira `UNKNOWN`. Pet com agendamento não é excluído (`PET_HAS_APPOINTMENTS`); `PET_NOT_FOUND` em detalhe/edição.
- Fuso `America/Sao_Paulo` ("Horários de Brasília"); disponibilidade e profissionais são rotas públicas; `GET /stores` não filtra por tipo de serviço.

## Regras gerais
- **Erros:** `{ error: { code, message, details[], trace_id } }`, `message` em pt; `422` por campo (`details[].field` em snake_case → camelCase); `429`/`503` com `Retry-After`.
- **Fim de sessão:** só `expired` ("Sessão expirada. Faça login novamente."); logout vale para todas as abas.
- Rotas públicas: `src/data/datasource/public-routes.ts` (mesma lista do mobile).
- Fotos (pet, perfil): `POST /images` no salvar, ≤ 10 MB, JPEG/PNG/WebP; `IMAGE_REJECTED`/`503` (API-035); 429/507 do upload têm tratamento próprio (`ctx-feature-account`).
- Sessão: troca de senha e confirmação de troca de e-mail devolvem tokens novos (as outras sessões caem).
- Monitoramento: Sentry sem PII (só o UUID da conta); 4xx nunca reportado.

## Casos de borda para QA
- Cadastro com e-mail existente; rede caindo entre o 202 e o login; F5 em "Confirmar e-mail"; duas abas (logout numa derruba a outra).
- Código com espaços, zeros à esquerda, 5 erros, 429; e-mail já confirmado ao abrir a página.
- Agendar com pet incompatível, horário tomado entre o passo 2 e o 3, 201 tardio após sair da tela, 2º envio depois de erro; recarregar em `passo=confirmar`; rascunho de outro usuário.
- Visitante em rota da conta (0 requisição privada); sessão expirando na rota; sair com a Início aberta.
- Larguras 320/390/768/1024/1440; zoom 200%; teclado só.
