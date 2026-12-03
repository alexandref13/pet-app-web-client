import { useMutation } from '@tanstack/react-query';

import { authApiRepository } from '../repository/auth-api-repository';

export function useResendVerificationMutation() {
  return useMutation({ mutationFn: (email: string) => authApiRepository.resendVerificationCode(email) });
}
