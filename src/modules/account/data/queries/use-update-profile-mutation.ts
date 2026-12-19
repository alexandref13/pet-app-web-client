import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { PhotoChange } from '@/data/models/image';
import { meKeys } from '@/data/queries/me-keys';
import { restartInFlight } from '@/data/queries/restart-in-flight';

import type { ProfileInput } from '../models/profile';
import { profileRepository } from '../repository/profile-repository';

export type UpdateProfileVariables = { input: ProfileInput; photo: PhotoChange };

// A resposta do PUT /me é o /me novo: escrita no cache (sem nova busca) e um GET que já estava em andamento é
// refeito (traria o estado antigo). No erro, o /me é buscado de novo (a foto pode ter mudado antes de falhar).
export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ input, photo }: UpdateProfileVariables) => profileRepository.update(input, photo),
    onSuccess: (user) => {
      queryClient.setQueryData(meKeys.detail(), user);
      restartInFlight(queryClient, meKeys.detail());
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: meKeys.detail() });
    },
  });
}
