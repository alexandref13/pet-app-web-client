import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { meRepository } from '@/data/repository/me-repository';
import { RootRouter } from '@/navigation/RootRouter';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser } from '@/test/support/session';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));

// Páginas de pets (lazy) com sessão: lista vazia, sem rede
vi.mock('@/data/datasource/pets-datasource', () => ({
  petsDatasource: { list: vi.fn(async () => []) },
}));
// Agendamento (lazy, WC-005): o serviço não está na loja (sem rede)
vi.mock('@/modules/appointments/data/datasource/booking-datasource', () => ({
  bookingDatasource: {
    listServices: vi.fn(async () => ({ items: [], page: 0, size: 50, total_items: 0, total_pages: 0 })),
    listProfessionals: vi.fn(async () => ({ professional_mode: 'OFF', items: [] })),
    getAvailability: vi.fn(),
  },
}));
// Agenda (lazy, WC-007): nenhum agendamento, sem rede
vi.mock('@/data/datasource/appointments-datasource', () => ({
  appointmentsDatasource: {
    list: vi.fn(async () => ({ items: [], page: 0, size: 20, total_items: 0, total_pages: 0 })),
    listPetUpcoming: vi.fn(async () => ({ items: [], page: 0, size: 50, total_items: 0, total_pages: 0 })),
    get: vi.fn(),
    create: vi.fn(),
    cancel: vi.fn(),
  },
}));
// Explorar (lazy, WC-003): nenhuma loja, sem rede
vi.mock('@/data/datasource/stores-datasource', () => ({
  storesDatasource: { list: vi.fn(async () => ({ items: [], page: 0, size: 20, total_items: 0, total_pages: 0 })) },
}));

function renderRouter(route: string | { pathname: string; state?: unknown }) {
  return renderWithProviders(
    <>
      <RootRouter />
      <LocationProbe />
    </>,
    { route },
  );
}

const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';
const STORE_ID = '5e110000-0000-4000-8000-000000000001';

// O <header> do Page também conta como banner no jsdom: o do site é o primeiro
const siteHeader = () => screen.getAllByRole('banner')[0];
const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;

describe('RootRouter', () => {
  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
  });

  it('deve mostrar o carregamento enquanto a sessao e desconhecida', () => {
    renderWithProviders(<RootRouter />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando sessão');
  });

  describe('visitante (sem sessao)', () => {
    beforeEach(() => {
      useSessionStore.getState().clearSession();
    });

    it.each([
      ['/', 'Início'],
      ['/explorar', 'Explorar'],
    ])('%s abre %s dentro do layout do site, sem convite de pagina', async (route, title) => {
      renderRouter(route);

      // Explorar é lazy (WC-003)
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Abas' })).toBeInTheDocument();
      expect(within(siteHeader()).getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    });

    it.each([
      ['/agenda', 'Agenda', LOGIN_PROMPT_COPY.agenda],
      ['/pets', 'Meus pets', LOGIN_PROMPT_COPY.pets],
      ['/conta', 'Conta', LOGIN_PROMPT_COPY.account],
      ['/confirmar-email', 'Confirmar e-mail', LOGIN_PROMPT_COPY.verifyEmail],
      // WC-008: o cadastro de pet tem o motivo próprio; ficha e edição usam o de pets
      ['/pets/novo', 'Cadastrar pet', LOGIN_PROMPT_COPY.petForm],
      [`/pets/${PET_ID}`, 'Meus pets', LOGIN_PROMPT_COPY.pets],
      [`/pets/${PET_ID}/editar`, 'Editar pet', LOGIN_PROMPT_COPY.pets],
      // WC-004: agendamento aberto direto (nova aba, link colado) pelo visitante
      [`/lojas/${STORE_ID}/agendar?servico=${PET_ID}`, 'Agendar', LOGIN_PROMPT_COPY.booking],
      // WC-017: um agendamento (placeholder até a WC-007) e a página de confirmado
      [`/agenda/${PET_ID}`, 'Agendamento', LOGIN_PROMPT_COPY.agenda],
      [`/agenda/${PET_ID}/confirmado`, 'Agendamento confirmado', LOGIN_PROMPT_COPY.agenda],
    ])('%s mantem o h1 %s e mostra o convite com o motivo', (route, title, message) => {
      renderRouter(route);
      const main = screen.getByRole('main');

      expect(within(main).getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      expect(within(main).getByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
      expect(within(main).getByText(message)).toBeInTheDocument();
      expect(within(main).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
      expect(within(main).getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/criar-conta');
      expect(within(main).queryByText('Em breve')).not.toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Abas' })).toBeInTheDocument();
    });

    it.each([
      ['Entrar', '/entrar'],
      ['Criar conta', '/criar-conta'],
    ])('o %s do convite leva a pagina atual (caminho + busca) no estado', async (name, pathname) => {
      renderRouter('/pets?aba=2');

      await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name }));

      expect(screen.getByTestId('pathname')).toHaveTextContent(pathname);
      expect(locationState()).toEqual({ from: '/pets?aba=2' });
    });

    it.each([
      ['/entrar', 'Entrar'],
      ['/criar-conta', 'Criar conta'],
      ['/esqueci-senha', 'Recuperar senha'],
      // Sem o e-mail da etapa 1 (URL direta) e sem a concessão em memória (recarregou): recomeça pela etapa 1
      ['/esqueci-senha/codigo', 'Recuperar senha'],
      ['/esqueci-senha/nova-senha', 'Recuperar senha'],
    ])('%s mostra a pagina %s (fora do layout do site)', async (route, title) => {
      renderRouter(route);

      // Criar conta é lazy (WC-011)
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      expect(screen.queryByRole('navigation', { name: 'Abas' })).not.toBeInTheDocument();
    });

    it('recarregar a nova senha avisa que precisa de um novo codigo', () => {
      renderRouter('/esqueci-senha/nova-senha');

      expect(screen.getByRole('alert')).toHaveTextContent('Por segurança, peça um novo código para redefinir a senha.');
    });

    it('caminho desconhecido vai para o Inicio (replace)', () => {
      renderRouter('/qualquer');

      expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/);
    });
  });

  describe('com sessao', () => {
    beforeEach(() => {
      useSessionStore.getState().setSession('access-1');
    });

    it.each([
      ['/', 'Início'],
      ['/explorar', 'Explorar'],
      ['/agenda', 'Agenda'],
      ['/pets', 'Meus pets'],
      ['/conta', 'Conta'],
    ])('%s abre %s dentro do layout do site, sem convite', async (route, title) => {
      renderRouter(route);

      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Abas' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: LOGIN_PROMPT_TITLE })).not.toBeInTheDocument();
      expect(within(siteHeader()).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    });

    it('agendamento (WC-005): pagina do fluxo, sem convite; servico fora da loja = indisponivel', async () => {
      // Conta sem pendências: o /me conferido ao abrir (WC-006) libera o fluxo
      const getMe = vi.spyOn(meRepository, 'get').mockResolvedValue({ ...customerUser, petIds: [PET_ID] });
      onTestFinished(() => getMe.mockRestore());
      renderRouter(`/lojas/${STORE_ID}/agendar?servico=${PET_ID}`);
      const main = screen.getByRole('main');

      expect(await within(main).findByRole('heading', { level: 1, name: 'Agendar' })).toBeInTheDocument();
      expect(await within(main).findByText('Este serviço não está mais disponível.')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: LOGIN_PROMPT_TITLE })).not.toBeInTheDocument();
    });

    it('agendamento (WC-007, lazy): /agenda/:id com id fora do formato = nao encontrado, com a aba Agenda marcada', async () => {
      renderRouter('/agenda/abc');
      const main = screen.getByRole('main');

      expect(await within(main).findByRole('heading', { level: 2, name: 'Agendamento não encontrado.' })).toBeInTheDocument();
      expect(within(main).getByRole('heading', { level: 1, name: 'Agendamento' })).toBeInTheDocument();
      expect(within(main).getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/agenda');
      const tabs = screen.getByRole('navigation', { name: 'Abas' });
      expect(within(tabs).getByRole('link', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
    });

    it('confirmado (WC-017, lazy): id fora do formato = nao encontrado, com a aba Agenda marcada', async () => {
      renderRouter('/agenda/abc/confirmado');
      const main = screen.getByRole('main');

      expect(await within(main).findByText('Agendamento não encontrado.')).toBeInTheDocument();
      expect(within(main).getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/agenda');
      const tabs = screen.getByRole('navigation', { name: 'Abas' });
      expect(within(tabs).getByRole('link', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
    });

    it.each(['/entrar', '/criar-conta', '/qualquer', '/esqueci-senha', '/esqueci-senha/codigo', '/esqueci-senha/nova-senha'])(
      '%s vai para o Inicio',
      (route) => {
        renderRouter(route);

        expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
        expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/);
      },
    );

    it.each([
      [{ from: '/pets' }, '/pets', 'Meus pets'],
      [{ from: '/agenda?dia=2026-12-20' }, '/agenda', 'Agenda'],
      [{ from: '//evil.com' }, '/', 'Início'],
      [{ from: '/confirmar-email' }, '/', 'Início'],
    ])('/entrar com estado %j vai para %s', async (state, pathname, title) => {
      renderRouter({ pathname: '/entrar', state });

      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent(new RegExp(`^${pathname}$`));
    });
  });
});
