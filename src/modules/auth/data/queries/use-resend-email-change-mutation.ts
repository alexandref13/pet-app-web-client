import { useMutation } from '@tanstack/react-query';

import { emailChangeRepository } from '../repository/email-change-repository';

// Sem segredo nas variáveis; gcTime 0 + reset() no controller como as outras duas da troca de e-mail
export function useResendEmailChangeMutation() {
  return useMutation({
    gcTime: 0,
    mutationFn: (): Promise<string> => emailChangeRepository.resend(),
  });
}
