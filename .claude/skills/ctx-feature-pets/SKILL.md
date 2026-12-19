---
name: ctx-feature-pets
description: Pets do cliente no web-client (WC-008, WC-005) — lista, detalhe, cadastrar, editar e excluir pet (/pets, /pets/:petId), PetForm, foto do pet, cache da lista (writeFreshPetsList, FRESHNESS.profile), PET_NOT_FOUND, PET_HAS_APPOINTMENTS, SegmentedField, ButtonLink com rótulo curto, usePetsQuery em src/data. Use em tasks que tocam pets ou leem a lista de pets (agendamento, Início).
---

# Pets (web-client)

Referência de comportamento: mobile `ctx-feature-pets`. API: `../backend/docs/api/pets.md` (`/me/pets`, PUT de substituição total).

## Comportamento
- Rotas (`paths.ts`): `/pets`, `/pets/novo`, `/pets/:petId`, `/pets/:petId/editar`, todas atrás de `RequireAccount` (`RootRouter.tsx`); páginas lazy no chunk `src/modules/pets/pets-pages.ts` (`lazyPage`), nunca baixado pelo visitante.
- Criar/editar/excluir voltam à lista com aviso via `useRouteNotice` (`ctx-feature-guest-mode`). Detalhe a 320 empilha avatar e tiles; grade com card "Cadastrar outro pet" ≥ 1200.
- "Não encontrado" (`PetNotFound`) vem de `PET_NOT_FOUND`; excluir com agendamento futuro → `PET_HAS_APPOINTMENTS` (ambos em `src/data/datasource/api-error.ts` e `shared/helpers/has-api-error-code.ts`).
- Foto: rascunho + `POST /images` no salvar; erros de upload e recusa seguem `ctx-convencoes` (§ Foto) e `ctx-feature-account` (`isPhotoUploadLimitError`).

## Arquivos-chave
- Dados compartilhados em `src/data/`: `datasource/pets-datasource.ts`, `repository/pets-repository.ts`, `models/pet.ts`, `queries/{pets-keys,use-pets-query}.ts` (movidos na WC-005 para o agendamento ler sem importar `modules/pets`).
- Módulo `src/modules/pets/`: `controllers/use-{pets,pet-detail,pet-form,delete-pet}.ts`, `data/queries/{pets-list-cache,pet-not-found-cache,remove-detail-when-unobserved,use-*-mutation}.ts`.
- Também `service/{pet-form-mapper,pet-validation,pet-labels,pet-navigation}.ts` e `presentation/{components/{PetCard,PetForm,PetNotFound},pages/*}`.
- Compartilhados usados: `Avatar`, `SegmentedField`, `ButtonLink`, `shared/utils/pet-sizes.ts` (`acceptedSizesLabel`).

## Estado e cache
- A API devolve array cru; o repositório embrulha em `{ items }` para o `listSeed` — `src/data/repository/pets-repository.ts:48`.
- `writeFreshPetsList(queryClient, update)` preserva `dataUpdatedAt` (escrita local não estende frescor); `FRESHNESS.profile` = 5 min (`src/data/queries/query-freshness.ts`).
- `PetForm` aceita `cancelState` (volta ao agendamento com o estado do checklist).

## Componentes compartilhados nascidos aqui
- `SegmentedField` (radios nativos, quebra de linha, alvos 44 px; marcado = visto + laranja claro); user-event 14 move a seleção com setas.
- `ButtonLink` com `icon`, `shortLabel`/`shortLabelSuffix` (rótulo curto < 768 com sufixo oculto: o nome acessível contém o texto visível, WCAG 2.5.3), `labelSuffix` e `state`.

## Testes
- Rota com página lazy: `findBy*`; teste de sessão que renderiza `/pets` precisa mockar `pets-datasource` (`src/test/navigation/RootRouter.test.tsx`). Fixtures `src/test/support/pets.ts`.
- Nome acessível medir pelo `aria-label`, não pelo texto (falso alarme "TThor").

## Histórico
- WC-008 (2026-12-19): CRUD de pets, chunk lazy, `writeFreshPetsList`, `SegmentedField`, `ButtonLink` curto.
- WC-005 (2026-12-19): dados de pets movidos para `src/data/`.
- WC-006 (2026-12-19): `PetForm.cancelState` para voltar ao agendamento.
