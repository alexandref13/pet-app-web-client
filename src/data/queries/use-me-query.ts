import { useQuery } from '@tanstack/react-query';

import { meRepository } from '@/data/repository/me-repository';

import { meKeys } from './me-keys';
import { FRESHNESS, READER_OPTIONS } from './query-freshness';

// Usuário logado. O dono (o layout do site, sempre montado na área logada) refaz ao voltar para a aba depois de
// FRESHNESS.identity; quem só lê (isReader) nunca dispara requisição por montar, focar ou reconectar.
// enabled: false para o visitante (WC-016); a query desligada continua 'pending' e o refetch() ignora o enabled.
export function useMeQuery({ isReader = false, enabled = true }: { isReader?: boolean; enabled?: boolean } = {}) {
  return useQuery({
    queryKey: meKeys.detail(),
    queryFn: () => meRepository.get(),
    staleTime: FRESHNESS.identity,
    enabled,
    ...(isReader ? READER_OPTIONS : {}),
  });
}
