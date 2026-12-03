import { useQuery } from '@tanstack/react-query';

import { meRepository } from '@/data/repository/me-repository';

import { meKeys } from './me-keys';
import { FRESHNESS, READER_OPTIONS } from './query-freshness';

// Usuário logado. O dono (o layout do site, sempre montado na área logada) refaz ao voltar para a aba depois de
// FRESHNESS.identity; quem só lê (isReader) nunca dispara requisição por montar, focar ou reconectar.
export function useMeQuery({ isReader = false }: { isReader?: boolean } = {}) {
  return useQuery({
    queryKey: meKeys.detail(),
    queryFn: () => meRepository.get(),
    staleTime: FRESHNESS.identity,
    ...(isReader ? READER_OPTIONS : {}),
  });
}
