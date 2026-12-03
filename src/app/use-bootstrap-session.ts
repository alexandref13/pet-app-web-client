import { useCallback, useEffect, useState } from 'react';

import { sessionRepository } from '@/data/repository/session-repository';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

type BootstrapSession = {
  isError: boolean;
  errorMessage: string;
  retry: () => void;
};

// Restaura a sessão no boot; só falhas transitórias chegam aqui como erro
export function useBootstrapSession(): BootstrapSession {
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    sessionRepository.restoreSession().catch((restoreError: unknown) => {
      if (!isCancelled) setError(restoreError);
    });
    return () => {
      isCancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((current) => current + 1);
  }, []);

  return { isError: error !== null, errorMessage: getErrorMessage(error), retry };
}
