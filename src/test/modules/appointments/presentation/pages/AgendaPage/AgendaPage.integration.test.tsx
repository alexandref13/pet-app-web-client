import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { ApiError } from '@/data/datasource/api-error';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import type { AppointmentPageDto } from '@/data/dtos/appointment-dto';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { toAppointmentPage } from '@/data/repository/appointments-repository';
import { RootRouter } from '@/navigation/RootRouter';
import { LOGIN_PROMPT_COPY } from '@/shared/helpers/login-prompt';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import {
  appointmentDto,
  appointmentPageDto,
  deferred,
  makeAppointmentDto,
} from '@/test/support/appointments';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { seedMe } from '@/test/support/session';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));
// Só o datasource é falso: página lazy, controller, cache (createQueryClient) e rotas reais
vi.mock('@/data/datasource/appointments-datasource');

const list = vi.mocked(appointmentsDatasource.list);
// Relógio fixo: 1/12/2026; os agendamentos de exemplo são em 5/12/2026
const NOW = Date.parse('2026-12-01T12:00:00Z');

const serverError = () => new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' });

function renderSite(route = '/agenda', setup?: (client: ReturnType<typeof createQueryClient>) => void) {
  const client = createQueryClient();
  seedMe(client);
  setup?.(client);
  renderWithProviders(
    <>
      <RootRouter />
      <LocationProbe />
    </>,
    { route, client },
  );
  return client;
}

const main = () => screen.getByRole('main');
const findTitle = (name = 'Agenda') => screen.findByRole('heading', { level: 1, name });
const tabsNav = () => within(main()).getByRole('navigation', { name: 'Agendamentos' });
const tabLink = (name: 'Próximos' | 'Anteriores') => within(tabsNav()).getByRole('link', { name });
const status = () => within(main()).getByRole('status');
// A 1ª lista do main é a das abas (SegmentedNav); a dos cartões vem depois
const cardList = () => {
  const lists = within(main()).getAllByRole('list');
  expect(lists).toHaveLength(2);
  return lists[1];
};
const findCardList = () => waitFor(cardList);
const cards = () => within(cardList()).getAllByRole('listitem');
const cardLinks = () => cards().map((card) => within(card).getByRole('link'));
const scopes = () => list.mock.calls.map(([params]) => `${params.scope}:${params.page}`);

describe('Agenda (integração com datasource falso)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    useSessionStore.setState(initialSessionState);
    useSessionStore.getState().setSession('access-1');
    list.mockResolvedValue(appointmentPageDto([]));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(['/agenda', '/agenda?aba=anteriores'])('visitante em %s: convite de login (h1 "Agenda"), 0 requisicoes', async (route) => {
    useSessionStore.getState().clearSession();
    renderSite(route);

    expect(await findTitle()).toBeInTheDocument();
    expect(within(main()).getByText(LOGIN_PROMPT_COPY.agenda)).toBeInTheDocument();
    expect(within(main()).queryByRole('navigation', { name: 'Agendamentos' })).not.toBeInTheDocument();
    expect(list).not.toHaveBeenCalled();
  });

  it('Proximos: acao "Agendar servico", abas, anuncios e cartoes com o link do detalhe', async () => {
    const page = deferred<AppointmentPageDto>();
    list.mockReturnValueOnce(page.promise);
    renderSite();

    expect(await findTitle()).toBeInTheDocument();
    expect(within(main()).getByRole('link', { name: 'Agendar serviço' })).toHaveAttribute('href', '/explorar');
    expect(tabLink('Próximos')).toHaveAttribute('aria-current', 'page');
    expect(tabLink('Próximos')).toHaveAttribute('href', '/agenda');
    expect(tabLink('Anteriores')).not.toHaveAttribute('aria-current');
    expect(tabLink('Anteriores')).toHaveAttribute('href', '/agenda?aba=anteriores');
    expect(status()).toHaveTextContent('Carregando agendamentos');
    expect(within(main()).getByText('Carregando agendamentos', { selector: 'span' })).toBeInTheDocument();

    page.resolve(
      appointmentPageDto(
        [appointmentDto(), makeAppointmentDto(1, { professional: { id: null, name: 'Carla' } })],
        { totalItems: 2 },
      ),
    );

    expect(await findCardList()).toBeInTheDocument();
    expect(status()).toHaveTextContent('2 agendamentos');
    expect(cards()).toHaveLength(2);
    const [first, second] = cards();
    const link = within(first).getByRole('link');
    expect(link).toHaveAccessibleName('Banho · Thor, sábado, 5 de dezembro de 2026 às 10:30');
    expect(link).toHaveAttribute('href', '/agenda/1a2b3c4d-0000-4000-8000-000000000001');
    expect(within(first).getByRole('heading', { level: 2 })).toContainElement(link);
    expect(within(first).getByText('10:30 · Loja Demo Pet App')).toBeInTheDocument();
    expect(within(first).getByText('Agendado')).toBeInTheDocument();
    // Bloco de data decorativo
    expect(within(first).getByText('SÁB').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(within(first).getByText('05/12').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(within(second).getByText('10:30 · Loja Demo Pet App · Carla')).toBeInTheDocument();
    // Só um link por cartão
    expect(within(first).getAllByRole('link')).toHaveLength(1);
    expect(scopes()).toEqual(['upcoming:0']);
    expect(list).toHaveBeenCalledWith({ scope: 'upcoming', page: 0, size: 20 });
  });

  it('trocar de aba: so a aba aberta busca, o cache da outra fica; Voltar volta sem nova requisicao; foco no link', async () => {
    list.mockImplementation(async ({ scope }) =>
      scope === 'upcoming'
        ? appointmentPageDto([appointmentDto()])
        : appointmentPageDto([makeAppointmentDto(2, { status: 'COMPLETED' })]),
    );
    const client = renderSite();
    const user = userEvent.setup();
    await findCardList();
    const upcomingUpdatedAt = client.getQueryState(appointmentsKeys.list('upcoming'))?.dataUpdatedAt;

    await user.click(tabLink('Anteriores'));

    expect(screen.getByTestId('search')).toHaveTextContent('?aba=anteriores');
    expect(await within(main()).findByText('Concluído')).toBeInTheDocument();
    expect(tabLink('Anteriores')).toHaveAttribute('aria-current', 'page');
    expect(tabLink('Anteriores')).toHaveFocus();
    expect(scopes()).toEqual(['upcoming:0', 'past:0']);
    expect(client.getQueryState(appointmentsKeys.list('upcoming'))?.dataUpdatedAt).toBe(upcomingUpdatedAt);

    await user.click(screen.getByRole('button', { name: BACK_LABEL }));

    expect(screen.getByTestId('search')).toBeEmptyDOMElement();
    expect(await within(main()).findByText('Agendado')).toBeInTheDocument();
    expect(tabLink('Próximos')).toHaveAttribute('aria-current', 'page');
    expect(scopes()).toEqual(['upcoming:0', 'past:0']);
  });

  it('aba desconhecida: troca pela forma canonica (replace) e abre Proximos', async () => {
    renderSite('/agenda?aba=todos');

    await waitFor(() => expect(screen.getByTestId('search')).toBeEmptyDOMElement());
    expect(await within(main()).findByRole('heading', { level: 2, name: 'Você ainda não tem agendamentos' })).toBeInTheDocument();
    expect(tabLink('Próximos')).toHaveAttribute('aria-current', 'page');
    expect(scopes()).toEqual(['upcoming:0']);
  });

  it('Anteriores: COMPLETED, status desconhecido e SCHEDULED que ja passou, cada um com o seu selo', async () => {
    list.mockResolvedValue(
      appointmentPageDto([
        makeAppointmentDto(1, { status: 'SCHEDULED', starts_at: '2026-11-30T13:00:00Z', ends_at: '2026-11-30T14:00:00Z' }),
        makeAppointmentDto(2, { status: 'COMPLETED' }),
        makeAppointmentDto(3, { status: 'NO_SHOW' }),
        makeAppointmentDto(4, { status: 'CANCELLED', cancelled_by: 'CUSTOMER' }),
      ]),
    );
    renderSite('/agenda?aba=anteriores');

    await findCardList();
    const labels = ['Agendado', 'Concluído', 'Status indisponível', 'Cancelado pelo cliente'];
    expect(cards()).toHaveLength(labels.length);
    cards().forEach((card, index) => expect(within(card).getByText(labels[index])).toBeInTheDocument());
    expect(list).toHaveBeenCalledWith({ scope: 'past', page: 0, size: 20 });
  });

  it('Mostrar mais: pagina seguinte com aria-busy, sem repetir id, anuncio e foco no 1o cartao novo quando o botao some', async () => {
    const next = deferred<AppointmentPageDto>();
    list
      .mockResolvedValueOnce(appointmentPageDto([makeAppointmentDto(1), makeAppointmentDto(2)], { totalItems: 3, totalPages: 2 }))
      .mockReturnValueOnce(next.promise);
    renderSite();
    const user = userEvent.setup();
    await findCardList();
    expect(status()).toHaveTextContent('3 agendamentos');

    const more = within(main()).getByRole('button', { name: 'Mostrar mais agendamentos' });
    await user.click(more);

    expect(more).toHaveAttribute('aria-busy', 'true');
    expect(more).toHaveFocus();
    // Clique durante o carregamento não pede outra página
    await user.click(more);
    expect(scopes()).toEqual(['upcoming:0', 'upcoming:1']);

    next.resolve(appointmentPageDto([makeAppointmentDto(2), makeAppointmentDto(3)], { page: 1, totalItems: 3, totalPages: 2 }));

    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(status()).toHaveTextContent('Mais agendamentos carregados');
    expect(within(main()).queryByRole('button', { name: 'Mostrar mais agendamentos' })).not.toBeInTheDocument();
    expect(cardLinks()[2]).toHaveFocus();
    expect(cardLinks()[2]).toHaveAttribute('href', '/agenda/1a2b3c4d-0000-4000-8000-000000000103');
  });

  it('Mostrar mais falha: erro na linha e "Tentar novamente" no mesmo botao; a lista fica; a 2a tentativa carrega', async () => {
    list
      .mockResolvedValueOnce(appointmentPageDto([makeAppointmentDto(1)], { totalItems: 2, totalPages: 2 }))
      .mockRejectedValueOnce(serverError())
      .mockResolvedValueOnce(appointmentPageDto([makeAppointmentDto(2)], { page: 1, totalItems: 2, totalPages: 2 }));
    renderSite();
    const user = userEvent.setup();
    await findCardList();
    const button = within(main()).getByRole('button', { name: 'Mostrar mais agendamentos' });

    await user.click(button);

    expect(await within(main()).findByRole('alert')).toHaveTextContent('Erro do servidor.');
    expect(button).toHaveAccessibleName('Tentar novamente');
    expect(button).toHaveFocus();
    expect(cards()).toHaveLength(1);
    expect(status()).toBeEmptyDOMElement();

    await user.click(button);

    await waitFor(() => expect(cards()).toHaveLength(2));
    expect(within(main()).queryByRole('alert')).not.toBeInTheDocument();
    expect(status()).toHaveTextContent('Mais agendamentos carregados');
    expect(scopes()).toEqual(['upcoming:0', 'upcoming:1', 'upcoming:1']);
  });

  it.each([
    ['/agenda', 'Você ainda não tem agendamentos', 'Agende banho, tosa e outros serviços para seu pet.'],
    ['/agenda?aba=anteriores', 'Nenhum agendamento anterior', null],
  ])('vazio em %s: titulo, descricao e "Explorar lojas"', async (route, title, description) => {
    renderSite(route);

    const heading = await within(main()).findByRole('heading', { level: 2, name: title });
    const empty = heading.parentElement as HTMLElement;
    expect(within(empty).getByRole('link', { name: 'Explorar lojas' })).toHaveAttribute('href', '/explorar');
    if (description) expect(within(empty).getByText(description)).toBeInTheDocument();
    else expect(empty.querySelectorAll('p')).toHaveLength(0);
    expect(status()).toHaveTextContent(title);
  });

  it('erro sem dados: ErrorState com "Tentar novamente" que busca de novo', async () => {
    list.mockRejectedValueOnce(serverError()).mockResolvedValueOnce(appointmentPageDto([appointmentDto()]));
    renderSite();
    const user = userEvent.setup();

    const alert = await within(main()).findByRole('alert');
    expect(alert).toHaveTextContent('Erro do servidor.');
    expect(status()).toBeEmptyDOMElement();

    await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

    expect(await findCardList()).toBeInTheDocument();
    expect(status()).toHaveTextContent('1 agendamento');
    expect(scopes()).toEqual(['upcoming:0', 'upcoming:0']);
  });

  it('recarga que falha com a lista em cache: a lista fica, sem ErrorState', async () => {
    list.mockRejectedValue(serverError());
    renderSite('/agenda', (client) => {
      // Lista velha (40 s): a página monta, mostra o cache e refaz em segundo plano
      client.setQueryData(
        appointmentsKeys.list('upcoming'),
        { pages: [toAppointmentPage(appointmentPageDto([appointmentDto()]))], pageParams: [0] },
        { updatedAt: NOW - 40_000 },
      );
    });

    expect(await findCardList()).toBeInTheDocument();
    await waitFor(() => expect(list).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(within(main()).queryByRole('alert')).not.toBeInTheDocument());
    expect(cards()).toHaveLength(1);
    expect(status()).toHaveTextContent('1 agendamento');
  });
});
