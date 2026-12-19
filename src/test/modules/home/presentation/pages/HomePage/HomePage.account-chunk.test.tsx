import { act, screen, within } from '@testing-library/react';

import { storesDatasource } from '@/data/datasource/stores-datasource';
import { HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import {
  HOME_HEADLINE,
  LOADING_NEXT_APPOINTMENT_LABEL,
  LOADING_PETS_LABEL,
} from '@/modules/home/service/home-copy';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { storePageDto } from '@/test/support/stores';

// O chunk das seções da conta (home-account-sections) sob controle do teste: quando é pedido e quando chega
const chunk = vi.hoisted(() => {
  let resolve: (module: unknown) => void = () => undefined;
  const promise = new Promise((onResolve) => {
    resolve = onResolve;
  });
  return { requested: vi.fn(), promise, resolve: (module: unknown) => resolve(module) };
});

vi.mock('@/modules/home/home-account-sections', () => {
  chunk.requested();
  return chunk.promise;
});
vi.mock('@/data/datasource/stores-datasource');

function FakeAccountSections() {
  return <p>seções da conta</p>;
}

describe('Início: chunk das seções da conta', () => {
  beforeEach(() => {
    vi.mocked(storesDatasource.list).mockResolvedValue(storePageDto({ items: [] }));
  });

  it('visitante: o chunk nem é pedido', async () => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
    renderWithProviders(<HomePage />);

    expect(await screen.findByText('Nenhuma loja com serviços por enquanto.')).toBeInTheDocument();
    expect(chunk.requested).not.toHaveBeenCalled();
  });

  it('com sessão: faixa, atalhos e vitrine já na tela enquanto o chunk chega; as duas seções com título e carregando', async () => {
    useSessionStore.getState().setSession('access-1');
    renderWithProviders(<HomePage />);

    expect(screen.getByText(HOME_HEADLINE)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Atalhos' })).toBeInTheDocument();
    expect(await screen.findByText('Nenhuma loja com serviços por enquanto.')).toBeInTheDocument();
    expect(chunk.requested).toHaveBeenCalledTimes(1);
    const next = screen.getByRole('region', { name: 'Próximo agendamento' });
    const pets = screen.getByRole('region', { name: 'Meus pets' });
    expect(next).toHaveAttribute('aria-busy', 'true');
    expect(within(next).getByRole('status')).toHaveTextContent(LOADING_NEXT_APPOINTMENT_LABEL);
    expect(within(pets).getByRole('status')).toHaveTextContent(LOADING_PETS_LABEL);
    // O Loading do site (página inteira) não aparece
    expect(screen.getAllByRole('status')).toHaveLength(2);

    await act(async () => chunk.resolve({ AccountSections: FakeAccountSections }));

    expect(await screen.findByText('seções da conta')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Próximo agendamento' })).not.toBeInTheDocument();
    expect(screen.getByText(HOME_HEADLINE)).toBeInTheDocument();
  });
});
