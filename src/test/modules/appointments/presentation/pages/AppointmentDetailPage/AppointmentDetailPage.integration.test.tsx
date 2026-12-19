import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import { createQueryClient } from '@/app/query-client';
import { ApiError } from '@/data/datasource/api-error';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import type { AppointmentDto } from '@/data/dtos/appointment-dto';
import type { AppointmentPage, AppointmentScope } from '@/data/models/appointment';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { toAppointmentPage } from '@/data/repository/appointments-repository';
import { availabilityKeys } from '@/modules/appointments/data/queries/availability-keys';
import { RootRouter } from '@/navigation/RootRouter';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import {
  APPOINTMENT_ID,
  appointmentDto,
  appointmentNotCancellableError,
  appointmentNotFoundError,
  appointmentPageDto,
  deferred,
  makeAppointmentDto,
} from '@/test/support/appointments';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { seedMe } from '@/test/support/session';
import { SERVICE_ID, STORE_ID } from '@/test/support/stores';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));
// Só o datasource é falso: página lazy, controller, mutation, cache (createQueryClient) e rotas reais
vi.mock('@/data/datasource/appointments-datasource');

const getAppointment = vi.mocked(appointmentsDatasource.get);
const cancelAppointment = vi.mocked(appointmentsDatasource.cancel);
// Relógio fixo: 1/12/2026 12:00 UTC; o agendamento de exemplo é sábado 5/12/2026 10:30 (São Paulo)
const NOW = Date.parse('2026-12-01T12:00:00Z');
const ROUTE = `/agenda/${APPOINTMENT_ID}`;
const cancelledDto = () => appointmentDto({ status: 'CANCELLED', cancelled_by: 'CUSTOMER' });

type ListSeed = { scope: AppointmentScope; items: AppointmentDto[]; updatedAt?: number; totalPages?: number };

function seedList(client: QueryClient, { scope, items, updatedAt = NOW, totalPages = 1 }: ListSeed) {
  const data: InfiniteData<AppointmentPage> = {
    pages: [toAppointmentPage(appointmentPageDto(items, { totalPages }))],
    pageParams: [0],
  };
  client.setQueryData(appointmentsKeys.list(scope), data, { updatedAt });
}

function renderDetail(route = ROUTE, setup?: (client: QueryClient) => void) {
  const client = createQueryClient();
  seedMe(client);
  setup?.(client);
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  renderWithProviders(
    <>
      <RootRouter />
      <LocationProbe />
    </>,
    { route, client },
  );
  return { client, invalidate };
}

// Chaves invalidadas (na ordem)
const invalidatedKeys = (invalidate: { mock: { calls: unknown[][] } }) =>
  invalidate.mock.calls.map(([filters]) => JSON.stringify((filters as { queryKey: unknown }).queryKey));
const key = (queryKey: readonly unknown[]) => JSON.stringify(queryKey);

const main = () => screen.getByRole('main');
const findTitle = (name = 'Banho · Thor') => screen.findByRole('heading', { level: 1, name });
const cancelButton = () => within(main()).queryByRole('button', { name: 'Cancelar agendamento' });
const dialog = () => screen.getByRole('dialog', { name: 'Cancelar agendamento?' });
const confirmButton = () => within(dialog()).getByRole('button', { name: 'Cancelar agendamento' });
const pageStatus = () =>
  within(main())
    .getAllByRole('status')
    .find((element) => element.tagName === 'P') as HTMLElement;
const pressEsc = () => fireEvent(dialog(), new Event('cancel', { cancelable: true }));

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(cancelButton() as HTMLElement);
  return dialog();
}

describe('Detalhe do agendamento (integração com datasource falso)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    useSessionStore.setState(initialSessionState);
    useSessionStore.getState().setSession('access-1');
    getAppointment.mockResolvedValue(appointmentDto());
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('dados', () => {
    it('semeado por uma lista fresca: 0 requisicoes', async () => {
      renderDetail(ROUTE, (client) => seedList(client, { scope: 'upcoming', items: [appointmentDto()] }));

      expect(await findTitle()).toBeInTheDocument();
      expect(getAppointment).not.toHaveBeenCalled();
    });

    it('lista velha (30 s) nao semeia: "Carregando" e o detalhe buscado uma vez', async () => {
      getAppointment.mockResolvedValue(appointmentDto({ customer_note: 'Do servidor.' }));
      renderDetail(ROUTE, (client) =>
        seedList(client, { scope: 'upcoming', items: [appointmentDto()], updatedAt: NOW - 30_000 }),
      );

      expect(await findTitle('Agendamento')).toBeInTheDocument();
      expect(within(main()).getByText('Carregando agendamento')).toBeInTheDocument();
      expect(await within(main()).findByText('Do servidor.')).toBeInTheDocument();
      expect(getAppointment.mock.calls).toEqual([[APPOINTMENT_ID]]);
    });

    it('sem seed: "Carregando agendamento" com o titulo "Agendamento", depois um GET', async () => {
      const response = deferred<AppointmentDto>();
      getAppointment.mockReturnValueOnce(response.promise);
      renderDetail();

      expect(await findTitle('Agendamento')).toBeInTheDocument();
      expect(within(main()).getByText('Carregando agendamento')).toBeInTheDocument();
      response.resolve(appointmentDto());

      expect(await findTitle()).toBeInTheDocument();
      expect(getAppointment.mock.calls).toEqual([[APPOINTMENT_ID]]);
    });

    it('seed cujo 1o GET responde 404: nao encontrado, "Ver agenda" e as listas invalidadas uma vez', async () => {
      getAppointment.mockRejectedValue(appointmentNotFoundError());
      const { client, invalidate } = renderDetail(ROUTE, (queryClient) =>
        seedList(queryClient, { scope: 'past', items: [appointmentDto()], updatedAt: NOW - 29_000 }),
      );
      expect(await findTitle()).toBeInTheDocument();
      expect(getAppointment).not.toHaveBeenCalled();

      // O seed envelhece e o detalhe é buscado (foco na janela, por exemplo): o agendamento sumiu
      vi.setSystemTime(NOW + 2000);
      await act(() => client.refetchQueries({ queryKey: appointmentsKeys.detail(APPOINTMENT_ID) }));

      const message = await within(main()).findByRole('heading', { level: 2, name: 'Agendamento não encontrado.' });
      expect(screen.getByRole('heading', { level: 1, name: 'Agendamento' })).toBeInTheDocument();
      expect(within(main()).getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/agenda');
      expect(message).toHaveFocus();
      expect(getAppointment).toHaveBeenCalledTimes(1);
      expect(invalidatedKeys(invalidate)).toEqual([key(appointmentsKeys.lists())]);
    });

    it('detalhe gravado (nao seed) e um GET que falha com 404 depois: continua mostrando o agendamento', async () => {
      getAppointment.mockResolvedValueOnce(appointmentDto()).mockRejectedValueOnce(appointmentNotFoundError());
      const { client } = renderDetail();
      expect(await findTitle()).toBeInTheDocument();

      await act(() => client.refetchQueries({ queryKey: appointmentsKeys.detail(APPOINTMENT_ID) }));

      expect(getAppointment).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('heading', { level: 1, name: 'Banho · Thor' })).toBeInTheDocument();
      expect(within(main()).queryByText('Agendamento não encontrado.')).not.toBeInTheDocument();
    });

    it('sem seed, 404: nao encontrado e as listas invalidadas uma vez', async () => {
      getAppointment.mockRejectedValue(appointmentNotFoundError());
      const { invalidate } = renderDetail();

      expect(await within(main()).findByText('Agendamento não encontrado.')).toBeInTheDocument();
      expect(invalidatedKeys(invalidate)).toEqual([key(appointmentsKeys.lists())]);
    });

    it('id fora do formato: nao encontrado sem requisicao nem invalidacao', async () => {
      const { invalidate } = renderDetail('/agenda/abc');

      expect(await within(main()).findByText('Agendamento não encontrado.')).toBeInTheDocument();
      expect(getAppointment).not.toHaveBeenCalled();
      expect(invalidate).not.toHaveBeenCalled();
    });

    it('outra falha: ErrorState e "Tentar novamente" busca de novo', async () => {
      getAppointment
        .mockRejectedValueOnce(new ApiError({ status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' }))
        .mockResolvedValueOnce(appointmentDto());
      const user = userEvent.setup();
      renderDetail();

      const alert = await within(main()).findByRole('alert');
      expect(alert).toHaveTextContent('Serviço indisponível.');
      await user.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

      expect(await findTitle()).toBeInTheDocument();
      expect(getAppointment).toHaveBeenCalledTimes(2);
    });
  });

  describe('conteudo', () => {
    it('titulo com o selo, trilha, cartao da data e as linhas (loja com link, profissional, observacao por ultimo)', async () => {
      getAppointment.mockResolvedValue(
        appointmentDto({ professional: { id: null, name: 'Carla' }, customer_note: 'Tem medo\nde secador.' }),
      );
      renderDetail();

      expect(await findTitle()).toBeInTheDocument();
      expect(document.title).toBe('Banho · Thor · Pet App');
      const header = screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
      expect(within(header).getByText('Agendado')).toBeInTheDocument();
      const trail = within(header).getByRole('navigation', { name: 'Trilha' });
      expect(within(trail).getByRole('link', { name: 'Agenda' })).toHaveAttribute('href', '/agenda');
      expect(within(trail).getByText('Sáb, 5 dez')).toHaveAttribute('aria-current', 'page');
      expect(within(main()).getByText('Sábado, 5 de dezembro de 2026')).toBeInTheDocument();
      expect(within(main()).getByText('10:30 às 11:15')).toBeInTheDocument();

      const terms = within(main()).getAllByRole('term').map((term) => term.textContent);
      expect(terms).toEqual(['Serviço', 'Loja', 'Pet', 'Profissional', 'Duração', 'Valor', 'Sua observação']);
      const values = within(main()).getAllByRole('definition');
      expect(values.map((value) => value.textContent)).toEqual([
        'Banho',
        'Loja Demo Pet App',
        'Thor',
        'Carla',
        '45 min',
        'R$\u00a054,90',
        'Tem medo\nde secador.',
      ]);
      expect(within(values[1]).getByRole('link', { name: 'Loja Demo Pet App' })).toHaveAttribute('href', `/lojas/${STORE_ID}`);
    });

    it('sem profissional e sem observacao: as linhas nao aparecem', async () => {
      renderDetail();

      await findTitle();
      const terms = within(main()).getAllByRole('term').map((term) => term.textContent);
      expect(terms).toEqual(['Serviço', 'Loja', 'Pet', 'Duração', 'Valor']);
    });

    it.each([
      ['concluido', { status: 'COMPLETED' }, 'Concluído'],
      ['status desconhecido', { status: 'NO_SHOW' }, 'Status indisponível'],
      ['cancelado pela loja', { status: 'CANCELLED', cancelled_by: 'STORE' }, 'Cancelado pela loja'],
      ['agendado que ja passou', { starts_at: '2026-11-30T13:00:00Z', ends_at: '2026-11-30T14:00:00Z' }, 'Agendado'],
    ] as const)('%s: sem "Cancelar agendamento" e a trilha leva a Anteriores', async (_label, patch, badge) => {
      getAppointment.mockResolvedValue(appointmentDto(patch));
      renderDetail();

      await findTitle();
      expect(within(screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement).getByText(badge)).toBeInTheDocument();
      expect(cancelButton()).not.toBeInTheDocument();
      expect(within(main()).getByRole('link', { name: 'Agenda' })).toHaveAttribute('href', '/agenda?aba=anteriores');
    });
  });

  describe('cancelar', () => {
    it('abre a folha: h2, descricao ligada, foco no "Voltar"; Esc e "Voltar" fecham e o foco volta ao botao', async () => {
      const user = userEvent.setup();
      renderDetail();
      await findTitle();

      const sheet = await openDialog(user);
      const description = within(sheet).getByText('O horário fica livre para outros clientes.');
      expect(sheet).toHaveAttribute('aria-describedby', description.id);
      expect(within(sheet).getByRole('heading', { level: 2, name: 'Cancelar agendamento?' })).toBeInTheDocument();
      expect(within(sheet).getByRole('button', { name: 'Voltar' })).toHaveFocus();

      pressEsc();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(cancelButton()).toHaveFocus();

      await openDialog(user);
      await user.click(within(dialog()).getByRole('button', { name: 'Voltar' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(cancelButton()).toHaveFocus();
      expect(cancelAppointment).not.toHaveBeenCalled();
    });

    it('dois toques no mesmo tick: um POST; ocupado com aria-busy e Esc bloqueado; sucesso → selo, foco no h1 e anuncio', async () => {
      const response = deferred<AppointmentDto>();
      cancelAppointment.mockReturnValueOnce(response.promise);
      const user = userEvent.setup();
      renderDetail();
      await findTitle();
      await openDialog(user);

      act(() => {
        fireEvent.click(confirmButton());
        fireEvent.click(confirmButton());
      });

      await waitFor(() => expect(confirmButton()).toHaveAttribute('aria-busy', 'true'));
      expect(cancelAppointment.mock.calls).toEqual([[APPOINTMENT_ID]]);
      pressEsc();
      await user.click(within(dialog()).getByRole('button', { name: 'Voltar' }));
      expect(dialog()).toBeInTheDocument();

      response.resolve(cancelledDto());

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      const title = screen.getByRole('heading', { level: 1, name: 'Banho · Thor' });
      expect(title).toHaveFocus();
      expect(within(title.closest('header') as HTMLElement).getByText('Cancelado pelo cliente')).toBeInTheDocument();
      expect(cancelButton()).not.toBeInTheDocument();
      expect(pageStatus()).toHaveTextContent('Agendamento cancelado.');
      expect(cancelAppointment).toHaveBeenCalledTimes(1);
    });

    it('cache: Proximos fresco e completo → tira a linha (mesma idade) e invalida so Anteriores, agenda do pet e horarios', async () => {
      cancelAppointment.mockResolvedValueOnce(cancelledDto());
      const other = makeAppointmentDto(1);
      const user = userEvent.setup();
      const { client, invalidate } = renderDetail(ROUTE, (queryClient) =>
        seedList(queryClient, { scope: 'upcoming', items: [appointmentDto(), other], updatedAt: NOW - 1000 }),
      );
      await findTitle();
      await openDialog(user);

      await user.click(confirmButton());

      await waitFor(() => expect(pageStatus()).toHaveTextContent('Agendamento cancelado.'));
      const upcoming = client.getQueryData<InfiniteData<AppointmentPage>>(appointmentsKeys.list('upcoming'));
      expect(upcoming?.pages[0].items.map((item) => item.id)).toEqual([other.id]);
      expect(client.getQueryState(appointmentsKeys.list('upcoming'))?.dataUpdatedAt).toBe(NOW - 1000);
      expect(client.getQueryData(appointmentsKeys.detail(APPOINTMENT_ID))).toMatchObject({ status: 'CANCELLED' });
      expect(invalidatedKeys(invalidate)).toEqual([
        key(appointmentsKeys.list('past')),
        key(appointmentsKeys.petUpcomingAll()),
        key(availabilityKeys.service(STORE_ID, SERVICE_ID)),
      ]);
    });

    it.each([
      ['sem lista em cache', undefined],
      ['Proximos com paginas por carregar', { totalPages: 2 }],
      ['Proximos velho', { updatedAt: NOW - 30_000 }],
    ])('cache (%s): invalida lists() e os horarios', async (_label, listOptions) => {
      cancelAppointment.mockResolvedValueOnce(cancelledDto());
      const user = userEvent.setup();
      const { invalidate } = renderDetail(ROUTE, (queryClient) => {
        if (listOptions) seedList(queryClient, { scope: 'upcoming', items: [appointmentDto()], ...listOptions });
      });
      await findTitle();
      await openDialog(user);

      await user.click(confirmButton());

      await waitFor(() => expect(pageStatus()).toHaveTextContent('Agendamento cancelado.'));
      expect(invalidatedKeys(invalidate)).toEqual([
        key(appointmentsKeys.lists()),
        key(availabilityKeys.service(STORE_ID, SERVICE_ID)),
      ]);
    });

    it('409 e o estado refeito diz cancelado: folha fecha, alerta do servidor, detalhe e listas invalidados; o botao some e o foco vai ao h1', async () => {
      cancelAppointment.mockRejectedValueOnce(appointmentNotCancellableError());
      getAppointment.mockResolvedValueOnce(appointmentDto()).mockResolvedValueOnce(cancelledDto());
      const user = userEvent.setup();
      const { invalidate } = renderDetail();
      await findTitle();
      await openDialog(user);

      await user.click(confirmButton());

      expect(await within(main()).findByRole('alert')).toHaveTextContent('Este agendamento não pode mais ser cancelado.');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(invalidatedKeys(invalidate)).toEqual([key(appointmentsKeys.detail(APPOINTMENT_ID)), key(appointmentsKeys.lists())]);
      await waitFor(() => expect(cancelButton()).not.toBeInTheDocument());
      expect(screen.getByRole('heading', { level: 1, name: 'Banho · Thor' })).toHaveFocus();
      expect(within(main()).getAllByText('Cancelado pelo cliente').length).toBeGreaterThan(0);
    });

    it('409 e o estado refeito ainda agendado: o botao fica com o foco e a 2a tentativa funciona', async () => {
      cancelAppointment.mockRejectedValueOnce(appointmentNotCancellableError()).mockResolvedValueOnce(cancelledDto());
      const user = userEvent.setup();
      renderDetail();
      await findTitle();
      await openDialog(user);

      await user.click(confirmButton());

      expect(await within(main()).findByRole('alert')).toHaveTextContent('Este agendamento não pode mais ser cancelado.');
      await waitFor(() => expect(getAppointment).toHaveBeenCalledTimes(2));
      expect(cancelButton()).toHaveFocus();

      await openDialog(user);
      await user.click(confirmButton());

      await waitFor(() => expect(pageStatus()).toHaveTextContent('Agendamento cancelado.'));
      expect(within(main()).queryByRole('alert')).not.toBeInTheDocument();
      expect(cancelAppointment).toHaveBeenCalledTimes(2);
    });

    it('404 ao cancelar: nao encontrado com foco na mensagem e listas invalidadas uma vez', async () => {
      cancelAppointment.mockRejectedValueOnce(appointmentNotFoundError());
      const user = userEvent.setup();
      const { invalidate } = renderDetail();
      await findTitle();
      await openDialog(user);

      await user.click(confirmButton());

      const message = await within(main()).findByRole('heading', { level: 2, name: 'Agendamento não encontrado.' });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(message).toHaveFocus();
      expect(invalidatedKeys(invalidate)).toEqual([key(appointmentsKeys.lists())]);
    });

    it.each([
      ['500', new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' }), 'Erro do servidor.'],
      [
        '429',
        new ApiError({ status: 429, code: 'RATE_LIMITED', message: 'Muitas tentativas.', retryAfterSeconds: 30 }),
        'Muitas tentativas. Tente novamente em 30 s.',
      ],
    ])('%s: alerta, o botao fica com o foco, nada invalidado; a 2a tentativa funciona', async (_label, error, message) => {
      cancelAppointment.mockRejectedValueOnce(error).mockResolvedValueOnce(cancelledDto());
      const user = userEvent.setup();
      const { invalidate } = renderDetail();
      await findTitle();
      await openDialog(user);

      await user.click(confirmButton());

      expect(await within(main()).findByRole('alert')).toHaveTextContent(message);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(cancelButton()).toHaveFocus();
      expect(invalidate).not.toHaveBeenCalled();

      await openDialog(user);
      await user.click(confirmButton());

      await waitFor(() => expect(pageStatus()).toHaveTextContent('Agendamento cancelado.'));
      expect(screen.getByRole('heading', { level: 1, name: 'Banho · Thor' })).toHaveFocus();
    });
  });
});
