# Fila de aprendizados (PENDENTES)
Cada task anexa um bloco `## <ID> · AAAA-MM-DD · <status>` com uma linha por fato (`[impl]`/`[qa]`, com caminho). A `/curadoria` consolida nas `ctx-*` e esvazia a fila, deixando só o que não deu para confirmar.

## FIX booking-services-cache · 2026-12-19 · APPROVED (1 round)
- [impl] Agendamento vindo do perfil da loja nasce do cache dele: `findInFreshStoreServices` lê `storesKeys.detail` (nome) + `storesKeys.services` (páginas de 20), ambos sucesso/ocioso/não invalidados/dentro de `FRESHNESS.catalog`, idade = a mais velha; `useBookingServiceQuery` usa `initialData` + `initialDataUpdatedAt` de uma leitura só — `src/data/queries/store-catalog-cache.ts`
- [impl] Orçamento do agendamento a partir do perfil: `GET /me` + profissionais + pets (sem `services?size=50`); link direto ou > 5 min no perfil ainda busca o serviço com `size=50` (testes de contraste em `src/test/navigation/request-inventory-signed-in.test.tsx`)
- [orq] Navegador: perfil → Agendar = 3 chamadas (`/me`, `/me/pets`, profissionais); regra de porte vale com o seed (Thor médio bloqueado em "Banho porte grande")
- [orq] `RootRouter.integration` "refresh recusado: Inicio de visitante com Sessao expirada uma vez" falhou 1× na suíte inteira e passou 3× sozinho: instável sob carga, a investigar
