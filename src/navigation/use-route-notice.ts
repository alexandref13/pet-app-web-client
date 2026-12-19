import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { readNotice } from '@/shared/utils/location-state';

// A região viva já está montada (vazia) quando o texto entra: só assim o leitor de tela anuncia
export const NOTICE_DELAY_MS = 100;

// Aviso levado pela navegação (location.state.notice, ex.: "Pet cadastrado."): lido uma vez ao montar a página e tirado
// do histórico (recarregar ou voltar não repete). A página o mostra num <p role="status"> sempre montado.
export function useRouteNotice(): string | null {
  const location = useLocation();
  const navigate = useNavigate();
  const [notice] = useState(() => readNotice(location.state));
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), NOTICE_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (readNotice(location.state) !== null) {
      void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  return isVisible ? notice : null;
}
