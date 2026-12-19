import { useLocation, useNavigate } from 'react-router';

export const BACK_LABEL = 'Voltar (teste)';

// Mostra o caminho, a busca (?…) e o estado de navegação atuais e oferece o Voltar do histórico (testes de navegação)
export function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <p data-testid="pathname">{location.pathname}</p>
      <p data-testid="search">{location.search}</p>
      <p data-testid="location-state">{JSON.stringify(location.state ?? null)}</p>
      <button type="button" onClick={() => void navigate(-1)}>
        {BACK_LABEL}
      </button>
    </>
  );
}
