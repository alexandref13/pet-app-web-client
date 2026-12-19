import type { QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';

import { createQueryClient } from '@/app/query-client';
import { ApiError } from '@/data/datasource/api-error';
import { meKeys } from '@/data/queries/me-keys';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { usePetDetail } from '@/modules/pets/controllers/use-pet-detail';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import type { PetDto } from '@/modules/pets/data/dtos/pet-dto';
import type { PetInput, PetList } from '@/modules/pets/data/models/pet';
import { toPet, toPetList } from '@/modules/pets/data/repository/pets-repository';
import { petsKeys } from '@/modules/pets/data/queries/pets-keys';
import { useCreatePetMutation } from '@/modules/pets/data/queries/use-create-pet-mutation';
import { useDeletePetMutation } from '@/modules/pets/data/queries/use-delete-pet-mutation';
import { usePetQuery } from '@/modules/pets/data/queries/use-pet-query';
import { useUpdatePetMutation } from '@/modules/pets/data/queries/use-update-pet-mutation';
import { makeWrapper } from '@/test/support/query-client';
import { seedMe } from '@/test/support/session';
import {
  OTHER_PET_ID,
  PET_ID,
  otherPetDto,
  petDto,
  petHasAppointmentsError,
  petNotFoundError,
} from '@/test/support/pets';

vi.mock('@/modules/pets/data/datasource/pets-datasource');

const NOW = new Date('2026-12-19T12:00:00Z').getTime();
const MINUTE = 60_000;

const input: PetInput = {
  name: 'Thor',
  size: 'BIG',
  breed: 'Golden Retriever',
  sex: 'MALE',
  isVaccinated: false,
  isNeutered: true,
  specialCare: null,
};

function seedList(client: QueryClient, dtos: PetDto[], updatedAt = NOW) {
  client.setQueryData<PetList>(petsKeys.list(), toPetList(dtos), { updatedAt });
}

function isInvalidated(client: QueryClient, key: readonly unknown[]) {
  return client.getQueryState(key)?.isInvalidated ?? false;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('cache de pets (MOB-026)', () => {
  let client: QueryClient;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    // Frescor real (FRESHNESS.profile), não o staleTime 0 do cliente de teste
    client = createQueryClient();
    seedMe(client);
  });

  afterEach(() => {
    vi.useRealTimers();
    client.clear();
  });

  describe('detalhe semeado pela lista', () => {
    it('lista fresca: detalhe sem GET', async () => {
      seedList(client, [petDto, otherPetDto], NOW - MINUTE);

      const { result } = renderHook(() => usePetQuery(PET_ID), { wrapper: makeWrapper(client) });

      expect(result.current.data).toEqual(toPet(petDto));
      expect(result.current.isPending).toBe(false);
      await act(async () => {});
      expect(petsDatasource.get).not.toHaveBeenCalled();
    });

    it('lista com mais de 5 min: semeia, mas busca em segundo plano', async () => {
      seedList(client, [petDto], NOW - FRESHNESS.profile - MINUTE);
      vi.mocked(petsDatasource.get).mockResolvedValue({ ...petDto, name: 'Thor II' });

      const { result } = renderHook(() => usePetQuery(PET_ID), { wrapper: makeWrapper(client) });

      expect(result.current.data?.name).toBe('Thor');
      await waitFor(() => expect(result.current.data?.name).toBe('Thor II'));
      expect(petsDatasource.get).toHaveBeenCalledTimes(1);
    });

    it('lista invalidada: semeia, mas busca de novo', async () => {
      seedList(client, [petDto], NOW - MINUTE);
      await client.invalidateQueries({ queryKey: petsKeys.list(), refetchType: 'none' });
      vi.mocked(petsDatasource.get).mockResolvedValue(petDto);

      renderHook(() => usePetQuery(PET_ID), { wrapper: makeWrapper(client) });

      await waitFor(() => expect(petsDatasource.get).toHaveBeenCalledTimes(1));
    });

    it('seed + 404: "nao encontrado", lista e /me invalidados uma vez', async () => {
      seedList(client, [petDto], NOW - FRESHNESS.profile - MINUTE);
      vi.mocked(petsDatasource.get).mockRejectedValue(petNotFoundError());
      const invalidate = vi.spyOn(client, 'invalidateQueries');

      const { result, rerender } = renderHook(() => usePetDetail(PET_ID), { wrapper: makeWrapper(client) });

      await waitFor(() => expect(result.current.isNotFound).toBe(true));
      rerender();
      expect(result.current.pet).toBeNull();
      expect(result.current.view).toBeNull();
      expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([petsKeys.list(), meKeys.all]);
    });

    it.each([
      ['PET_NOT_FOUND', petNotFoundError()],
      ['MALFORMED_REQUEST', new ApiError({ status: 400, code: 'MALFORMED_REQUEST', message: 'Requisição inválida.' })],
    ])('sem lista, %s = nao encontrado', async (_code, error) => {
      vi.mocked(petsDatasource.get).mockRejectedValue(error);

      const { result } = renderHook(() => usePetDetail('nao-e-uuid'), { wrapper: makeWrapper(client) });

      await waitFor(() => expect(result.current.isNotFound).toBe(true));
      expect(result.current.isError).toBe(false);
    });

    it('detalhe confirmado continua na tela se o refetch der 404', async () => {
      client.setQueryData(petsKeys.detail(PET_ID), toPet(petDto), { updatedAt: NOW - FRESHNESS.profile - MINUTE });
      vi.mocked(petsDatasource.get).mockRejectedValue(petNotFoundError());

      const { result } = renderHook(() => usePetDetail(PET_ID), { wrapper: makeWrapper(client) });

      await waitFor(() => expect(petsDatasource.get).toHaveBeenCalledTimes(1));
      await act(async () => {});
      expect(result.current.isNotFound).toBe(false);
      expect(result.current.view?.name).toBe('Thor');
    });
  });

  describe('cadastrar', () => {
    it('grava o detalhe e invalida lista e /me', async () => {
      seedList(client, [otherPetDto]);
      vi.mocked(petsDatasource.create).mockResolvedValue(petDto);
      const { result } = renderHook(() => useCreatePetMutation(), { wrapper: makeWrapper(client) });

      await act(() => result.current.mutateAsync({ input, photo: { type: 'keep' } }));

      expect(client.getQueryData(petsKeys.detail(PET_ID))).toEqual(toPet(petDto));
      expect(isInvalidated(client, petsKeys.list())).toBe(true);
      expect(isInvalidated(client, meKeys.detail())).toBe(true);
    });

    it('erro (422) nao toca no cache', async () => {
      seedList(client, [otherPetDto]);
      vi.mocked(petsDatasource.create).mockRejectedValue(
        new ApiError({ status: 422, code: 'VALIDATION_ERROR', message: 'x', details: [{ field: 'name', message: 'y' }] }),
      );
      const { result } = renderHook(() => useCreatePetMutation(), { wrapper: makeWrapper(client) });

      await act(() => result.current.mutateAsync({ input, photo: { type: 'keep' } }).catch(() => undefined));

      expect(isInvalidated(client, petsKeys.list())).toBe(false);
      expect(isInvalidated(client, meKeys.detail())).toBe(false);
    });
  });

  describe('editar', () => {
    function renderUpdate() {
      return renderHook(() => useUpdatePetMutation(), { wrapper: makeWrapper(client) });
    }

    it('mesmo nome e lista fresca: troca a linha mantendo a idade; lista e /me nao invalidados', async () => {
      seedList(client, [otherPetDto, petDto], NOW - MINUTE);
      vi.setSystemTime(NOW + MINUTE);
      const updated = { ...petDto, is_vaccinated: false, is_neutered: true };
      vi.mocked(petsDatasource.update).mockResolvedValue(updated);
      const { result } = renderUpdate();

      await act(() => result.current.mutateAsync({ id: PET_ID, input, photo: { type: 'keep' } }));

      expect(client.getQueryData(petsKeys.detail(PET_ID))).toEqual(toPet(updated));
      expect(client.getQueryData<PetList>(petsKeys.list())?.items).toEqual([toPet(otherPetDto), toPet(updated)]);
      expect(client.getQueryState(petsKeys.list())?.dataUpdatedAt).toBe(NOW - MINUTE);
      expect(isInvalidated(client, petsKeys.list())).toBe(false);
      expect(isInvalidated(client, meKeys.detail())).toBe(false);
    });

    it.each([
      ['nome mudou (ordem pode mudar)', { ...petDto, name: 'Apolo' }, NOW - MINUTE],
      ['lista velha (> 5 min)', petDto, NOW - FRESHNESS.profile - MINUTE],
    ])('%s: lista invalidada, /me nao', async (_label, response, listAge) => {
      seedList(client, [petDto], listAge);
      vi.mocked(petsDatasource.update).mockResolvedValue(response);
      const { result } = renderUpdate();

      await act(() => result.current.mutateAsync({ id: PET_ID, input, photo: { type: 'keep' } }));

      expect(isInvalidated(client, petsKeys.list())).toBe(true);
      expect(isInvalidated(client, meKeys.detail())).toBe(false);
    });

    it('GET do detalhe em andamento durante o PUT e refeito (nao desfaz a escrita)', async () => {
      client.setQueryData(petsKeys.detail(PET_ID), toPet(petDto), { updatedAt: NOW - FRESHNESS.profile - MINUTE });
      const stale = deferred<PetDto>();
      const saved = { ...petDto, special_care: 'Nova observação' };
      vi.mocked(petsDatasource.get).mockReturnValueOnce(stale.promise).mockResolvedValue(saved);
      vi.mocked(petsDatasource.update).mockResolvedValue(saved);
      const { result } = renderHook(() => ({ query: usePetQuery(PET_ID), update: useUpdatePetMutation() }), {
        wrapper: makeWrapper(client),
      });
      await waitFor(() => expect(result.current.query.isFetching).toBe(true));

      await act(() => result.current.update.mutateAsync({ id: PET_ID, input, photo: { type: 'keep' } }));
      await act(async () => stale.resolve(petDto));

      await waitFor(() => expect(result.current.query.isFetching).toBe(false));
      expect(result.current.query.data?.specialCare).toBe('Nova observação');
      expect(petsDatasource.get).toHaveBeenCalledTimes(2);
    });

    it('404: lista e /me invalidados', async () => {
      seedList(client, [petDto]);
      vi.mocked(petsDatasource.update).mockRejectedValue(petNotFoundError());
      const { result } = renderUpdate();

      await act(() => result.current.mutateAsync({ id: PET_ID, input, photo: { type: 'keep' } }).catch(() => undefined));

      expect(isInvalidated(client, petsKeys.list())).toBe(true);
      expect(isInvalidated(client, meKeys.detail())).toBe(true);
    });

    it('409 (imagem em uso) nao toca no cache', async () => {
      seedList(client, [petDto]);
      vi.mocked(petsDatasource.update).mockRejectedValue(
        new ApiError({ status: 409, code: 'IMAGE_ALREADY_IN_USE', message: 'Imagem em uso.' }),
      );
      const { result } = renderUpdate();

      await act(() => result.current.mutateAsync({ id: PET_ID, input, photo: { type: 'keep' } }).catch(() => undefined));

      expect(isInvalidated(client, petsKeys.list())).toBe(false);
      expect(isInvalidated(client, meKeys.detail())).toBe(false);
    });
  });

  describe('excluir', () => {
    function renderDelete() {
      return renderHook(() => useDeletePetMutation(), { wrapper: makeWrapper(client) });
    }

    it('lista fresca: tira a linha sem buscar; /me invalidado; detalhe removido', async () => {
      seedList(client, [otherPetDto, petDto], NOW - MINUTE);
      client.setQueryData(petsKeys.detail(PET_ID), toPet(petDto));
      vi.mocked(petsDatasource.remove).mockResolvedValue(undefined);
      const { result } = renderDelete();

      await act(() => result.current.mutateAsync(PET_ID));

      expect(client.getQueryData<PetList>(petsKeys.list())?.items.map((item) => item.id)).toEqual([OTHER_PET_ID]);
      expect(client.getQueryState(petsKeys.list())?.dataUpdatedAt).toBe(NOW - MINUTE);
      expect(isInvalidated(client, petsKeys.list())).toBe(false);
      expect(isInvalidated(client, meKeys.detail())).toBe(true);
      expect(client.getQueryState(petsKeys.detail(PET_ID))).toBeUndefined();
    });

    it('lista velha: lista invalidada', async () => {
      seedList(client, [petDto], NOW - FRESHNESS.profile - MINUTE);
      vi.mocked(petsDatasource.remove).mockResolvedValue(undefined);
      const { result } = renderDelete();

      await act(() => result.current.mutateAsync(PET_ID));

      expect(isInvalidated(client, petsKeys.list())).toBe(true);
      expect(isInvalidated(client, meKeys.detail())).toBe(true);
    });

    it('404: lista e /me invalidados', async () => {
      seedList(client, [petDto]);
      vi.mocked(petsDatasource.remove).mockRejectedValue(petNotFoundError());
      const { result } = renderDelete();

      await act(() => result.current.mutateAsync(PET_ID).catch(() => undefined));

      expect(isInvalidated(client, petsKeys.list())).toBe(true);
      expect(isInvalidated(client, meKeys.detail())).toBe(true);
    });

    it('409 PET_HAS_APPOINTMENTS: nada muda', async () => {
      seedList(client, [petDto]);
      client.setQueryData(petsKeys.detail(PET_ID), toPet(petDto));
      vi.mocked(petsDatasource.remove).mockRejectedValue(petHasAppointmentsError());
      const { result } = renderDelete();

      await act(() => result.current.mutateAsync(PET_ID).catch(() => undefined));

      expect(client.getQueryData<PetList>(petsKeys.list())?.items).toHaveLength(1);
      expect(client.getQueryData(petsKeys.detail(PET_ID))).toEqual(toPet(petDto));
      expect(isInvalidated(client, petsKeys.list())).toBe(false);
      expect(isInvalidated(client, meKeys.detail())).toBe(false);
    });
  });
});
