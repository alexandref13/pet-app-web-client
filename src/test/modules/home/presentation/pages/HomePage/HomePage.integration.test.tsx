import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { ApiError } from '@/data/datasource/api-error';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { petsDatasource } from '@/data/datasource/pets-datasource';
import { storesDatasource } from '@/data/datasource/stores-datasource';
import type { AppointmentPageDto } from '@/data/dtos/appointment-dto';
import type { PetDto } from '@/data/dtos/pet-dto';
import type { StorePageDto } from '@/data/dtos/store-dto';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { toAppointmentPage } from '@/data/repository/appointments-repository';
import { RootRouter } from '@/navigation/RootRouter';
import {
  LOADING_NEXT_APPOINTMENT_LABEL,
  LOADING_PETS_LABEL,
  LOADING_STORES_LABEL,
  NO_APPOINTMENT_DESCRIPTION,
  NO_APPOINTMENT_TITLE,
  NO_STORES_MESSAGE,
} from '@/modules/home/service/home-copy';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { APPOINTMENT_ID, appointmentDto, appointmentPageDto, deferred } from '@/test/support/appointments';
import { LocationProbe } from '@/test/support/location-probe';
import { OTHER_PET_ID, otherPetDto, PET_ID, petDto } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { seedMe } from '@/test/support/session';
import { makeStoreDto, storePageDto } from '@/test/support/stores';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));
// Só os datasources são falsos: página, controllers, cache (createQueryClient), portão de conta e rotas reais
vi.mock('@/data/datasource/appointments-datasource');
vi.mock('@/data/datasource/pets-datasource');
vi.mock('@/data/datasource/stores-datasource');

const listAppointments = vi.mocked(appointmentsDatasource.list);
const getAppointment = vi.mocked(appointmentsDatasource.get);
const listPets = vi.mocked(petsDatasource.list);
const listStores = vi.mocked(storesDatasource.list);

// Relógio fixo: 1/12/2026; o agendamento de exemplo é sábado 5/12 às 10:30 de São Paulo
const NOW = Date.parse('2026-12-01T12:00:00Z');
const TWENTY_STORES = Array.from({ length: 20 }, (_, index) => makeStoreDto(index + 1));
const FIFTH_PET_ID = 'a1000000-0000-4000-8000-000000000005';

const serverError = () => new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' });

function renderSite(route = '/', setup?: (client: ReturnType<typeof createQueryClient>) => void) {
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
const section = (name: string) => within(main()).getByRole('region', { name });
const findSection = (name: string) => within(main()).findByRole('region', { name });
// Seções da conta: o chunk sob demanda chega depois; até lá a seção é o fallback (aria-busy) com o mesmo título
const findAccountSection = (name: 'Próximo agendamento' | 'Meus pets') =>
  waitFor(() => {
    const region = section(name);
    expect(region).not.toHaveAttribute('aria-busy');
    return region;
  });
const nextSection = () => section('Próximo agendamento');
const petsSection = () => section('Meus pets');
const shortcutsSection = () => section('Atalhos');
const showcaseSection = () => section('Pet shops');
const shortcut = (name: string) => within(shortcutsSection()).getByRole('link', { name: new RegExp(`^${name}`) });
const callCounts = () => [listAppointments.mock.calls.length, listPets.mock.calls.length, listStores.mock.calls.length];

describe('Início (integração com datasources falsos)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    useSessionStore.setState(initialSessionState);
    useSessionStore.getState().setSession('access-1');
    listAppointments.mockResolvedValue(
      appointmentPageDto([appointmentDto({ professional: { id: null, name: 'Carla' } })]),
    );
    listPets.mockResolvedValue([petDto, otherPetDto]);
    listStores.mockResolvedValue(storePageDto({ items: TWENTY_STORES, totalItems: 24 }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('com sessão', () => {
    it('as seções na ordem: próximo agendamento, meus pets, atalhos e pet shops; cada uma nomeada pelo h2', async () => {
      renderSite();

      expect(await findAccountSection('Próximo agendamento')).toBeInTheDocument();
      const headings = within(main())
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent);
      expect(headings).toEqual(['Próximo agendamento', 'Meus pets', 'Atalhos', 'Pet shops']);
      expect(within(main()).queryByRole('heading', { name: LOGIN_PROMPT_TITLE })).not.toBeInTheDocument();
    });

    it('próximo agendamento: selo, serviço · pet, loja · com profissional, dia e hora de São Paulo e "Ver detalhes"', async () => {
      renderSite();

      const card = await findAccountSection('Próximo agendamento');
      expect(await within(card).findByRole('heading', { level: 3, name: 'Banho · Thor' })).toBeInTheDocument();
      expect(within(card).getByText('Agendado')).toBeInTheDocument();
      expect(within(card).getByText('Loja Demo Pet App · com Carla')).toBeInTheDocument();
      expect(within(card).getByText('Sáb, 5 dez')).toBeInTheDocument();
      expect(within(card).getByText('10:30')).toBeInTheDocument();
      expect(within(card).getByRole('link', { name: 'Ver detalhes do agendamento' })).toHaveAttribute(
        'href',
        `/agenda/${APPOINTMENT_ID}`,
      );
      expect(listAppointments).toHaveBeenCalledTimes(1);
      expect(listAppointments).toHaveBeenCalledWith({ scope: 'upcoming', page: 0, size: 20 });
    });

    it('"Ver detalhes" abre o detalhe sem requisição (semeado pela lista de Próximos)', async () => {
      renderSite();
      const user = userEvent.setup();
      const card = await findAccountSection('Próximo agendamento');
      const before = callCounts();

      await user.click(await within(card).findByRole('link', { name: 'Ver detalhes do agendamento' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Banho · Thor' })).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent(`/agenda/${APPOINTMENT_ID}`);
      expect(getAppointment).not.toHaveBeenCalled();
      expect(callCounts()).toEqual(before);
    });

    it('meus pets: contagem, linhas que abrem a ficha e "Gerenciar pets"', async () => {
      renderSite();

      const pets = await findAccountSection('Meus pets');
      expect(await within(pets).findByText('Você tem 2 pets cadastrados')).toBeInTheDocument();
      expect(within(pets).getByRole('link', { name: 'Thor Golden Retriever · Grande' })).toHaveAttribute(
        'href',
        `/pets/${PET_ID}`,
      );
      expect(within(pets).getByRole('link', { name: 'Mel Shih-tzu · Pequeno' })).toHaveAttribute(
        'href',
        `/pets/${OTHER_PET_ID}`,
      );
      expect(within(pets).getByRole('link', { name: 'Gerenciar pets' })).toHaveAttribute('href', '/pets');
      expect(listPets).toHaveBeenCalledTimes(1);
    });

    it('meus pets: 4 pets mostram a contagem de todos e só as 3 primeiras linhas, na ordem da API', async () => {
      const extra = (id: string, name: string): PetDto => ({ ...petDto, id, name });
      listPets.mockResolvedValue([
        petDto,
        otherPetDto,
        extra('a1000000-0000-4000-8000-000000000004', 'Zeca'),
        extra(FIFTH_PET_ID, 'Amora'),
      ]);
      renderSite();

      const pets = await findAccountSection('Meus pets');
      expect(await within(pets).findByText('Você tem 4 pets cadastrados')).toBeInTheDocument();
      const rows = within(within(pets).getByRole('list')).getAllByRole('link');
      expect(rows).toHaveLength(3);
      expect(rows[0]).toHaveAccessibleName('Thor Golden Retriever · Grande');
      expect(rows[1]).toHaveAccessibleName('Mel Shih-tzu · Pequeno');
      expect(rows[2]).toHaveAccessibleName('Zeca Golden Retriever · Grande');
    });

    it('pet shops: 6 das 20 lojas da 1ª página como cartões (h3) que abrem o perfil, e "Ver todos os pet shops"', async () => {
      renderSite();

      const showcase = await findSection('Pet shops');
      await within(showcase).findByRole('heading', { level: 3, name: 'Pet Shop 1' });
      const cards = within(within(showcase).getByRole('list')).getAllByRole('listitem');
      expect(cards).toHaveLength(6);
      expect(within(showcase).getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
        'Pet Shop 1',
        'Pet Shop 2',
        'Pet Shop 3',
        'Pet Shop 4',
        'Pet Shop 5',
        'Pet Shop 6',
      ]);
      expect(within(cards[0]).getByRole('link')).toHaveAttribute('href', `/lojas/${TWENTY_STORES[0].id}`);
      expect(within(showcase).getByRole('link', { name: 'Ver todos os pet shops' })).toHaveAttribute(
        'href',
        '/explorar',
      );
      expect(listStores).toHaveBeenCalledTimes(1);
      expect(listStores).toHaveBeenCalledWith({ offer: 'services', q: '', page: 0 });
    });

    it('atalhos: 4 links na ordem, com descrição; com sessão "Meus pets" navega', async () => {
      renderSite();
      const user = userEvent.setup();
      await findSection('Atalhos');

      const links = within(within(shortcutsSection()).getByRole('list')).getAllByRole('link');
      expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Meus pets Veja e edite seus pets', '/pets'],
        ['Cadastrar pet Adicione um novo pet', '/pets/novo'],
        ['Agenda Seus agendamentos', '/agenda'],
        ['Explorar Lojas e serviços', '/explorar'],
      ]);

      await user.click(shortcut('Meus pets'));

      expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('busca da faixa: "Buscar" abre Explorar com o termo; o cabeçalho não tem outra busca no Início', async () => {
      renderSite();
      const user = userEvent.setup();
      await findSection('Pet shops');

      expect(within(screen.getAllByRole('banner')[0]).queryByRole('search')).not.toBeInTheDocument();
      expect(screen.getAllByRole('search')).toHaveLength(1);
      await user.type(screen.getByRole('searchbox', { name: 'Buscar pet shop' }), '  amigo ');
      await user.click(screen.getByRole('button', { name: 'Buscar' }));

      expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
      expect(screen.getByTestId('search')).toHaveTextContent(/^\?busca=amigo$/);
    });

    it('carregando: cada seção com o próprio Loading e as outras já na tela', async () => {
      const appointments = deferred<AppointmentPageDto>();
      const pets = deferred<PetDto[]>();
      const stores = deferred<StorePageDto>();
      listAppointments.mockReturnValueOnce(appointments.promise);
      listPets.mockReturnValueOnce(pets.promise);
      listStores.mockReturnValueOnce(stores.promise);
      renderSite();

      expect(await findAccountSection('Próximo agendamento')).toHaveTextContent(LOADING_NEXT_APPOINTMENT_LABEL);
      expect(petsSection()).toHaveTextContent(LOADING_PETS_LABEL);
      expect(showcaseSection()).toHaveTextContent(LOADING_STORES_LABEL);
      expect(within(nextSection()).getByRole('status')).toBeInTheDocument();

      await act(async () => pets.resolve([petDto]));

      expect(await within(petsSection()).findByText('Você tem 1 pet cadastrado')).toBeInTheDocument();
      expect(nextSection()).toHaveTextContent(LOADING_NEXT_APPOINTMENT_LABEL);
      expect(showcaseSection()).toHaveTextContent(LOADING_STORES_LABEL);

      await act(async () => {
        appointments.resolve(appointmentPageDto([]));
        stores.resolve(storePageDto({ items: [] }));
      });
    });

    it('vazios: sem agendamento ("Explorar lojas"), sem pets ("Cadastrar pet") e sem lojas', async () => {
      listAppointments.mockResolvedValue(appointmentPageDto([]));
      listPets.mockResolvedValue([]);
      listStores.mockResolvedValue(storePageDto({ items: [] }));
      renderSite();

      const next = await findAccountSection('Próximo agendamento');
      expect(await within(next).findByRole('heading', { level: 3, name: NO_APPOINTMENT_TITLE })).toBeInTheDocument();
      expect(within(next).getByText(NO_APPOINTMENT_DESCRIPTION)).toBeInTheDocument();
      expect(within(next).getByRole('link', { name: 'Explorar lojas' })).toHaveAttribute('href', '/explorar');
      expect(NO_APPOINTMENT_TITLE).toBe('Nenhum agendamento marcado');

      const pets = petsSection();
      expect(
        await within(pets).findByRole('heading', { level: 3, name: 'Você ainda não cadastrou pets' }),
      ).toBeInTheDocument();
      expect(within(pets).getByRole('link', { name: 'Cadastrar pet' })).toHaveAttribute('href', '/pets/novo');

      expect(await within(showcaseSection()).findByText(NO_STORES_MESSAGE)).toBeInTheDocument();
      expect(NO_STORES_MESSAGE).toBe('Nenhuma loja com serviços por enquanto.');
      expect(within(showcaseSection()).queryByRole('list')).not.toBeInTheDocument();
    });

    it.each([
      ['Próximo agendamento', listAppointments, 'Banho · Thor'],
      ['Meus pets', listPets, 'Você tem 2 pets cadastrados'],
      ['Pet shops', listStores, 'Pet Shop 1'],
    ] as const)('erro em "%s": só essa seção mostra o alerta e "Tentar novamente" refaz só ela', async (name, failing, loaded) => {
      // vi.mocked do datasource automockado: a fila de "Once" vale para esta chamada
      (failing as typeof listPets).mockRejectedValueOnce(serverError());
      renderSite();

      const failed = await findSection(name);
      const alert = await within(failed).findByRole('alert');
      const others = ['Próximo agendamento', 'Meus pets', 'Pet shops'].filter((other) => other !== name);
      for (const other of others) {
        await waitFor(() => expect(within(section(other)).queryByRole('status')).not.toBeInTheDocument());
        expect(within(section(other)).queryByRole('alert')).not.toBeInTheDocument();
      }
      const before = callCounts();

      await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

      expect(await within(section(name)).findByText(loaded)).toBeInTheDocument();
      expect(within(section(name)).queryByRole('alert')).not.toBeInTheDocument();
      const after = callCounts();
      expect(after.map((count, index) => count - before[index])).toEqual(
        [listAppointments, listPets, listStores].map((mock) => (mock === failing ? 1 : 0)),
      );
    });

    it('recarga em segundo plano que falha mantém o cartão do próximo agendamento (sem alerta)', async () => {
      listAppointments.mockRejectedValue(serverError());
      renderSite('/', (client) => {
        // Lista de Próximos velha no cache (mais de 30 s): montar o Início refaz e a recarga falha
        client.setQueryData(
          appointmentsKeys.list('upcoming'),
          { pages: [toAppointmentPage(appointmentPageDto([appointmentDto()]))], pageParams: [0] },
          { updatedAt: NOW - 60_000 },
        );
      });

      const next = await findAccountSection('Próximo agendamento');
      await waitFor(() => expect(listAppointments).toHaveBeenCalledTimes(1));
      await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

      expect(within(next).getByRole('heading', { level: 3, name: 'Banho · Thor' })).toBeInTheDocument();
      expect(within(next).queryByRole('alert')).not.toBeInTheDocument();
    });

    it('sair no Início desmonta as seções da conta e não faz requisição depois', async () => {
      renderSite();
      await within(await findAccountSection('Meus pets')).findByText('Você tem 2 pets cadastrados');
      await within(showcaseSection()).findByRole('heading', { level: 3, name: 'Pet Shop 1' });
      const before = callCounts();

      act(() => useSessionStore.getState().clearSession());

      expect(await within(main()).findByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
      expect(within(main()).queryByRole('region', { name: 'Próximo agendamento' })).not.toBeInTheDocument();
      expect(within(main()).queryByRole('region', { name: 'Meus pets' })).not.toBeInTheDocument();
      await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(callCounts()).toEqual(before);
    });
  });

  describe('visitante', () => {
    beforeEach(() => {
      useSessionStore.getState().clearSession();
    });

    it('sem as seções da conta e sem pedir pets nem agendamentos; atalhos e pet shops continuam', async () => {
      renderSite();

      expect(await findSection('Pet shops')).toBeInTheDocument();
      expect(await within(showcaseSection()).findByRole('heading', { level: 3, name: 'Pet Shop 1' })).toBeInTheDocument();
      expect(within(main()).getByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
      expect(shortcutsSection()).toBeInTheDocument();
      expect(within(main()).queryByRole('region', { name: 'Próximo agendamento' })).not.toBeInTheDocument();
      expect(within(main()).queryByRole('region', { name: 'Meus pets' })).not.toBeInTheDocument();
      expect(listAppointments).not.toHaveBeenCalled();
      expect(listPets).not.toHaveBeenCalled();
      expect(listStores).toHaveBeenCalledTimes(1);
    });

    it.each([
      ['Meus pets', LOGIN_PROMPT_COPY.pets],
      ['Cadastrar pet', LOGIN_PROMPT_COPY.petForm],
      ['Agenda', LOGIN_PROMPT_COPY.agenda],
    ])('atalho "%s": o clique abre o convite com o motivo, sem trocar a URL', async (name, copy) => {
      renderSite();
      const user = userEvent.setup();
      await findSection('Atalhos');

      await user.click(shortcut(name));

      const dialog = screen.getByRole('dialog', { name: LOGIN_PROMPT_TITLE });
      expect(dialog).toHaveAccessibleDescription(copy);
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/);
    });

    it.each([
      // O stub de <dialog> do jsdom não traduz Esc: o navegador entrega o evento cancel
      ['Esc', () => void fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))],
      ['Agora não', () => void fireEvent.click(screen.getByRole('button', { name: 'Agora não' }))],
    ])('atalho pelo teclado (Enter): %s fecha o convite e o foco volta ao atalho', async (_label, close) => {
      renderSite();
      const user = userEvent.setup();
      await findSection('Atalhos');

      shortcut('Agenda').focus();
      await user.keyboard('{Enter}');
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      close();

      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(shortcut('Agenda')).toHaveFocus();
      expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/);
    });

    it('"Entrar" no convite leva ao login com o Início como origem', async () => {
      renderSite();
      const user = userEvent.setup();
      await findSection('Atalhos');

      await user.click(shortcut('Cadastrar pet'));
      await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Entrar' }));

      expect(screen.getByTestId('pathname')).toHaveTextContent('/entrar');
      expect(JSON.parse(screen.getByTestId('location-state').textContent ?? 'null')).toEqual({ from: '/' });
    });

    it.each([
      ['Ctrl', { ctrlKey: true }],
      ['⌘', { metaKey: true }],
      ['Shift', { shiftKey: true }],
      ['Alt', { altKey: true }],
      ['botão do meio', { button: 1 }],
    ])('%s+clique num atalho fica com o navegador (sem convite)', async (_label, modifiers) => {
      renderSite();
      await findSection('Atalhos');

      const notPrevented = fireEvent.click(shortcut('Meus pets'), modifiers);

      expect(notPrevented).toBe(true);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('"Explorar" é um link comum também para o visitante', async () => {
      renderSite();
      const user = userEvent.setup();
      await findSection('Atalhos');

      await user.click(shortcut('Explorar'));

      expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
