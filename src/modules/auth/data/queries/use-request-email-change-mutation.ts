import { useMutation } from '@tanstack/react-query';

import type { EmailChangeInput } from '../models/email-change';
import { emailChangeRepository } from '../repository/email-change-repository';

// gcTime: 0 — a senha atual não fica no cache de mutations (o controller ainda chama reset() no finally)
export function useRequestEmailChangeMutation() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: EmailChangeInput): Promise<string> => emailChangeRepository.request(input),
  });
}
