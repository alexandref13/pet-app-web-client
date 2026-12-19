import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { AddressInput, UserAddress } from '../models/address';
import { addressesRepository } from '../repository/addresses-repository';

import { addressesKeys } from './addresses-keys';
import { invalidateAddresses } from './invalidate-addresses';

export type UpdateAddressVariables = { id: string; input: AddressInput };
type DeleteContext = { wasDefault: boolean };

// Sucesso ou erro (ex.: ADDRESS_NOT_FOUND — excluído em outra aba): a lista é buscada de novo. O /me só quando a
// mutation pode ter mexido no padrão (MOB-025): resposta que não diz isDefault: false, "Tornar padrão", exclusão do
// padrão (ou de um endereço fora do cache) e qualquer erro.
export function useCreateAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AddressInput) => addressesRepository.create(input),
    onSettled: (saved, error) =>
      invalidateAddresses(queryClient, { includeProfile: error !== null || saved?.isDefault !== false }),
  });
}

export function useUpdateAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: UpdateAddressVariables) => addressesRepository.update(id, input),
    onSettled: (saved, error) =>
      invalidateAddresses(queryClient, { includeProfile: error !== null || saved?.isDefault !== false }),
  });
}

export function useSetDefaultAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => addressesRepository.setDefault(id),
    onSettled: () => invalidateAddresses(queryClient, { includeProfile: true }),
  });
}

export function useDeleteAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string, DeleteContext>({
    mutationFn: (id: string) => addressesRepository.remove(id),
    // Lido antes da exclusão; endereço fora do cache conta como padrão (na dúvida, o /me é buscado de novo)
    onMutate: (id) => {
      const cached = queryClient.getQueryData<UserAddress[]>(addressesKeys.list());
      return { wasDefault: cached?.find((address) => address.id === id)?.isDefault ?? true };
    },
    onSettled: (_data, error, _id, context) =>
      invalidateAddresses(queryClient, { includeProfile: error !== null || context?.wasDefault !== false }),
  });
}
