import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { petsDatasource } from '@/data/datasource/pets-datasource';
import { storesDatasource } from '@/data/datasource/stores-datasource';
import { meKeys } from '@/data/queries/me-keys';
import { meRepository } from '@/data/repository/me-repository';
import { firstName } from '@/modules/home/controllers/use-home';
import { HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import { EMAIL_NOT_VERIFIED_NOTICE, HOME_HEADLINE } from '@/modules/home/service/home-copy';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { SESSION_EXPIRED_NOTICE } from '@/shared/helpers/session-end-messages';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { appointmentPageDto } from '@/test/support/appointments';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser, seedMe, unverifiedUser } from '@/test/support/session';
import { storePageDto } from '@/test/support/stores';

// A faixa do Início (saudação, chamada, avisos e /me). As seções têm o teste de integração ao lado; aqui os
// datasources delas só respondem vazio (nada vai à rede)
vi.mock('@/data/datasource/appointments-datasource');
vi.mock('@/data/datasource/pets-datasource');
vi.mock('@/data/datasource/stores-datasource');

const hero = () => screen.getByText(HOME_HEADLINE).parentElement as HTMLElement;

beforeEach(() => {
  vi.mocked(appointmentsDatasource.list).mockResolvedValue(appointmentPageDto([]));
  vi.mocked(petsDatasource.list).mockResolvedValue([]);
  vi.mocked(storesDatasource.list).mockResolvedValue(storePageDto({ items: [] }));
});

describe('HomePage', () => {
  beforeEach(() => {
    useSessionStore.getState().setSession('access-1');
  });

  it('cumprimenta pelo primeiro nome com as iniciais decorativas, sem aviso quando o e-mail ja foi confirmado', () => {
    renderWithProviders(<HomePage />);

    const title = screen.getByRole('heading', { level: 1, name: 'Início' });
    expect(title).toHaveClass('visually-hidden');
    expect(screen.getAllByRole('heading')[0]).toBe(title);
    expect(screen.getByText('Olá, Ana!')).toBeInTheDocument();
    expect(within(hero()).getByText('AS')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText(HOME_HEADLINE).tagName).toBe('P');
    expect(screen.queryByText(EMAIL_NOT_VERIFIED_NOTICE)).not.toBeInTheDocument();
  });

  it('com foto: <img> decorativa (alt vazio)', () => {
    const client = createTestClient();
    seedMe(client, { ...customerUser, photoUrl: '/api/images/387f39a7-0f4e-42a4-ab49-f60c8a069ed7' });
    renderWithProviders(<HomePage />, { client });

    const photo = hero().querySelector('img');
    expect(photo).toHaveAttribute('src', '/api/images/387f39a7-0f4e-42a4-ab49-f60c8a069ed7');
    expect(photo).toHaveAttribute('alt', '');
  });

  it('com e-mail nao confirmado mostra o aviso e o atalho para confirmar', () => {
    const client = createTestClient();
    seedMe(client, unverifiedUser);
    renderWithProviders(<HomePage />, { client });

    expect(screen.getByRole('alert')).toHaveTextContent(EMAIL_NOT_VERIFIED_NOTICE);
    expect(screen.getByRole('link', { name: 'Confirmar e-mail' })).toHaveAttribute('href', '/confirmar-email');
  });

  it('a busca grande fica na faixa (todas as larguras)', () => {
    renderWithProviders(<HomePage />);

    const search = within(hero()).getByRole('search', { name: 'Buscar pet shop' });
    expect(search).toHaveClass('inHero');
  });
});

describe('HomePage — /me sem cache', () => {
  beforeEach(() => {
    useSessionStore.getState().setSession('access-1');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function clientWithoutMe() {
    const client = createTestClient();
    client.removeQueries({ queryKey: meKeys.all });
    return client;
  }

  it('enquanto o /me chega: "Olá!" sem foto, sem Loading da pagina, e as secoes ja aparecem', () => {
    vi.spyOn(meRepository, 'get').mockReturnValue(new Promise(() => undefined));
    renderWithProviders(<HomePage />, { client: clientWithoutMe() });

    expect(meRepository.get).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Olá!')).toBeInTheDocument();
    // Linha da saudação só com o texto (nem foto nem iniciais)
    expect(screen.getByText('Olá!').parentElement?.children).toHaveLength(1);
    expect(screen.queryByText('Carregando')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByText(HOME_HEADLINE)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Próximo agendamento' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Meus pets' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Atalhos' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Pet shops' })).toBeInTheDocument();
  });

  it('falha do /me: ErrorState na faixa; "Tentar novamente" refaz so o /me', async () => {
    vi.spyOn(meRepository, 'get').mockRejectedValueOnce(new Error('falhou')).mockResolvedValueOnce(customerUser);
    renderWithProviders(<HomePage />, { client: clientWithoutMe() });

    const alert = await within(hero()).findByRole('alert');
    const callsBefore = [
      vi.mocked(appointmentsDatasource.list).mock.calls.length,
      vi.mocked(petsDatasource.list).mock.calls.length,
      vi.mocked(storesDatasource.list).mock.calls.length,
    ];

    await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Olá, Ana!')).toBeInTheDocument();
    expect(within(hero()).queryByRole('alert')).not.toBeInTheDocument();
    expect(meRepository.get).toHaveBeenCalledTimes(2);
    expect([
      vi.mocked(appointmentsDatasource.list).mock.calls.length,
      vi.mocked(petsDatasource.list).mock.calls.length,
      vi.mocked(storesDatasource.list).mock.calls.length,
    ]).toEqual(callsBefore);
  });
});

// WC-016: visitante no Início
describe('HomePage — visitante', () => {
  beforeEach(() => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('"Olá!" sem foto nem aviso de e-mail, sem /me, com o convite compacto e links com a origem', () => {
    const get = vi.spyOn(meRepository, 'get');
    const client = createTestClient();
    seedMe(client, unverifiedUser);
    renderWithProviders(<HomePage />, { client });

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByText('Olá!')).toBeInTheDocument();
    expect(screen.queryByText('Olá, Ana!')).not.toBeInTheDocument();
    expect(screen.queryByText(EMAIL_NOT_VERIFIED_NOTICE)).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
    expect(screen.getByText(LOGIN_PROMPT_COPY.home)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/criar-conta');
    expect(get).not.toHaveBeenCalled();
  });

  it('sessao expirada: aviso uma vez (o motivo sai da store) e some ao entrar', () => {
    useSessionStore.getState().clearSession('expired');
    renderWithProviders(<HomePage />);

    expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_NOTICE);
    expect(useSessionStore.getState().endReason).toBeNull();

    act(() => useSessionStore.getState().setSession('access-1'));

    expect(screen.queryByText(SESSION_EXPIRED_NOTICE)).not.toBeInTheDocument();
  });

  it('Inicio ja montado recebe o aviso quando a sessao expira', () => {
    renderWithProviders(<HomePage />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => useSessionStore.getState().clearSession('expired'));

    expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_NOTICE);
  });
});

describe('firstName', () => {
  it.each([
    ['Ana Souza', 'Ana'],
    ['  Bia  ', 'Bia'],
    ['', ''],
  ])('%j → %j', (name, first) => {
    expect(firstName(name)).toBe(first);
  });
});
