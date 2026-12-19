import { useMutation, useQueryClient } from '@tanstack/react-query';

import { meKeys } from '@/data/queries/me-keys';

import { emailChangeRepository } from '../repository/email-change-repository';

// gcTime: 0 — o código não fica no cache de mutations (o controller ainda chama reset() no finally). O sucesso inicia
// a sessão nova no repositório; nada de token passa por aqui.
export function useConfirmEmailChangeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    gcTime: 0,
    mutationFn: (code: string): Promise<void> => emailChangeRepository.confirm(code),
    // Devolver a promessa faz o mutateAsync esperar o /me novo (e-mail novo, já verificado): a Conta nunca mostra o
    // endereço antigo. 'all' refaz também o /me sem observador montado.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.all, refetchType: 'all' }),
  });
}
