import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';

import { useSessionStore } from '@/store/use-session-store';

import { paths } from './paths';

// Saiu, a sessão expirou ou outra aba removeu o token: o visitante cai no Início (replace). O boot
// (unknown → unauthenticated) não conta: a URL aberta continua valendo.
export function useGoHomeOnSessionEnd(): void {
  const navigate = useNavigate();
  // O navigate muda a cada troca de rota; a inscrição fica uma só
  const navigateRef = useRef(navigate);
  useEffect(() => {
    navigateRef.current = navigate;
  });
  useEffect(
    () =>
      useSessionStore.subscribe((state, prev) => {
        if (prev.status !== 'authenticated' || state.status === 'authenticated') return;
        void navigateRef.current(paths.home, { replace: true });
      }),
    [],
  );
}
