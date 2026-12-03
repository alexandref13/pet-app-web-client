import { useMeQuery } from '@/data/queries/use-me-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

// Primeiro nome para a saudação ("Ana Souza" → "Ana")
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

// Início (provisório): saudação e aviso de e-mail não confirmado. Vitrine de lojas e próximos agendamentos
// entram com as tasks de explorar e agenda.
export function useHome() {
  const me = useMeQuery();
  return {
    isLoading: me.isPending,
    isError: me.isError && !me.data,
    errorMessage: getErrorMessage(me.error),
    retry: () => void me.refetch(),
    greetingName: me.data ? firstName(me.data.name) : '',
    isEmailVerified: me.data?.isEmailVerified ?? true,
  };
}
