import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { meDatasource } from '@/data/datasource/me-datasource';
import { petsDatasource } from '@/data/datasource/pets-datasource';
import type { MeDto } from '@/data/dtos/me-dto';
import { meKeys } from '@/data/queries/me-keys';
import { toUser } from '@/data/repository/me-repository';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { bookingDatasource } from '@/modules/appointments/data/datasource/booking-datasource';
import type { SlotDto } from '@/modules/appointments/data/dtos/availability-dto';
import type { ProfessionalDto } from '@/modules/appointments/data/dtos/professional-dto';
import { BookingPage } from '@/modules/appointments/presentation/pages/BookingPage/BookingPage';
import { PetCreatePage } from '@/modules/pets/presentation/pages/PetCreatePage/PetCreatePage';
import { addDaysToIsoDate } from '@/shared/utils/iso-date';
import { saoPauloLocalToInstant } from '@/shared/utils/sao-paulo-time';
import { useBookingDraftStore, type BookingDraft } from '@/store/use-booking-draft-store';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { OTHER_PET_ID, otherPetDto, PET_ID, petDto } from '@/test/support/pets';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerMeDto } from '@/test/support/session';
import { SERVICE_ID, serviceDto, STORE_ID } from '@/test/support/stores';

// Fluxo de agendamento passos 1–2 (WC-005) com datasources falsos, MemoryRouter e relógio em 2026-12-01 09:00 de SP
vi.mock('@/data/datasource/me-datasource');
vi.mock('@/data/datasource/pets-datasource');
vi.mock('@/modules/appointments/data/datasource/booking-datasource');
vi.mock('@/data/datasource/appointments-datasource');

const getMe = vi.mocked(meDatasource.get);
const listPets = vi.mocked(petsDatasource.list);
const listServices = vi.mocked(bookingDatasource.listServices);
const listProfessionals = vi.mocked(bookingDatasource.listProfessionals);
const getAvailability = vi.mocked(bookingDatasource.getAvailability);
const listPetUpcoming = vi.mocked(appointmentsDatasource.listPetUpcoming);

const BASE = `/lojas/${STORE_ID}/agendar?servico=${SERVICE_ID}`;
const STEP2 = `${BASE}&passo=horario`;
const STEP3 = `${BASE}&passo=confirmar`;
const CHECKLIST_TITLE = 'Falta pouco para agendar';
const readyDto: MeDto = { ...customerMeDto, email_verified: true, pet_ids: [PET_ID, OTHER_PET_ID] };
const blockedDto: MeDto = { ...customerMeDto, email_verified: false, pet_ids: [] };
const carla: ProfessionalDto = { id: '9f0f0000-0000-4000-8000-000000000001', name: 'Carla', image_url: null };
const rodrigo: ProfessionalDto = { id: '9f0f0000-0000-4000-8000-000000000002', name: 'Rodrigo', image_url: null };

const apiError = (status: number | null, code: string, message = 'Erro.') => new ApiError({ status, code, message });

function slotDto(date: string, localTime: string): SlotDto {
  const startsAt = saoPauloLocalToInstant(date, localTime) ?? '';
  const endsAt = new Date(Date.parse(startsAt) + 45 * 60_000).toISOString().replace('.000Z', 'Z');
  return { starts_at: startsAt, ends_at: endsAt, local_time: localTime };
}

// Horários livres por dia (o resto da janela vem com slots: [])
let slotsByDate: Record<string, SlotDto[]> = {};

function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDaysToIsoDate(day, 1)) days.push(day);
  return days;
}

function serviceWith(acceptedSizes: string[] | null = null) {
  return { items: [{ ...serviceDto, accepted_sizes: acceptedSizes }], page: 0, size: 50, total_items: 1, total_pages: 1 };
}

function renderBooking(route: string = BASE, cachedMe: MeDto | null = readyDto) {
  const client = createTestClient();
  client.removeQueries({ queryKey: meKeys.detail() });
  if (cachedMe) client.setQueryData(meKeys.detail(), toUser(cachedMe));
  renderWithProviders(
    <>
      <Routes>
        <Route path="/lojas/:storeId/agendar" element={<BookingPage />} />
        <Route path="/lojas/:storeId" element={<h1>Loja</h1>} />
        <Route path="/pets/novo" element={<PetCreatePage />} />
      </Routes>
      <LocationProbe />
    </>,
    { route, client },
  );
  return client;
}

const draft = () => useBookingDraftStore.getState().draft;
const fullPath = () => `${screen.getByTestId('pathname').textContent}${screen.getByTestId('search').textContent}`;
const title = (name: string) => screen.findByRole('heading', { level: 1, name });
const continueButton = () => screen.getAllByRole('button', { name: 'Continuar' })[0];
const thor = () => screen.getByRole('radio', { name: 'Thor Golden Retriever · grande' });
const mel = () => screen.getByRole('radio', { name: 'Mel Shih-tzu · pequeno' });
const status = (text: string | RegExp) =>
  screen.getAllByRole('status').find((element) => (typeof text === 'string' ? element.textContent === text : text.test(element.textContent ?? '')));

function hydrate(patch: Partial<BookingDraft> = {}) {
  const store = useBookingDraftStore.getState();
  store.start(STORE_ID, SERVICE_ID);
  const slot = slotDto('2026-12-05', '10:30');
  store.hydrate({
    storeId: STORE_ID,
    serviceId: SERVICE_ID,
    petId: PET_ID,
    professional: { kind: 'none' },
    date: '2026-12-05',
    slot: { startsAt: slot.starts_at, endsAt: slot.ends_at, localTime: '10:30' },
    note: '',
    ...patch,
  });
}

describe('BookingPage (integração)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
    useBookingDraftStore.getState().reset();
    slotsByDate = {
      '2026-12-05': [slotDto('2026-12-05', '09:00'), slotDto('2026-12-05', '10:30'), slotDto('2026-12-05', '14:00')],
      '2026-12-07': [slotDto('2026-12-07', '19:00')],
    };
    getMe.mockResolvedValue(readyDto);
    listPets.mockResolvedValue([petDto, otherPetDto]);
    listServices.mockResolvedValue(serviceWith());
    listProfessionals.mockResolvedValue({ professional_mode: 'OFF', items: [] });
    listPetUpcoming.mockResolvedValue({ items: [], page: 0, size: 50, total_items: 0, total_pages: 0 });
    getAvailability.mockImplementation(async ({ from, to }) => ({
      time_zone: 'America/Sao_Paulo',
      days: daysBetween(from, to).map((date) => ({ date, slots: slotsByDate[date] ?? [] })),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('portão da conta (WC-006)', () => {
    it('checking: "Verificando sua conta" enquanto o /me e conferido', () => {
      getMe.mockReturnValue(new Promise<MeDto>(() => undefined));
      renderBooking();

      expect(screen.getByRole('heading', { level: 1, name: 'Agendar' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Verificando sua conta');
      expect(screen.queryByRole('group', { name: 'Pet' })).not.toBeInTheDocument();
    });

    it('unavailable: ErrorState cujo "Tentar novamente" confere o /me de novo e libera os passos', async () => {
      getMe.mockRejectedValueOnce(apiError(null, 'NETWORK_ERROR', 'Sem conexão com a internet.')).mockResolvedValue(readyDto);
      renderBooking(BASE, null);

      const alert = await screen.findByRole('alert');
      await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(getMe).toHaveBeenCalledTimes(2);
    });

    it('blocked: o checklist abre sozinho; "Agora nao" fecha com foco no h1 e "Ver pendencias" reabre', async () => {
      getMe.mockResolvedValue(blockedDto);
      renderBooking();
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      const dialog = await screen.findByRole('dialog', { name: CHECKLIST_TITLE });
      await user.click(within(dialog).getByRole('button', { name: 'Agora não' }));

      expect(screen.getByRole('heading', { level: 1, name: 'Agendar' })).toHaveFocus();
      expect(screen.getByRole('heading', { level: 2, name: 'Faltam alguns itens na sua conta' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Ver pendências' }));
      expect(screen.getByRole('dialog', { name: CHECKLIST_TITLE })).toBeInTheDocument();
    });

    it('depois de pronto o portao fica travado: um /me novo sem requisito nao desmonta os passos nem o rascunho', async () => {
      const client = renderBooking();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('radio', { name: /^Thor/ }));

      act(() => client.setQueryData(meKeys.detail(), toUser(blockedDto)));

      expect(thor()).toBeChecked();
      expect(screen.queryByText('Faltam alguns itens na sua conta')).not.toBeInTheDocument();
      expect(draft()?.petId).toBe(PET_ID);
    });
  });

  describe('serviço', () => {
    it.each([
      ['sem servico', `/lojas/${STORE_ID}/agendar`],
      ['servico que nao e UUID', `/lojas/${STORE_ID}/agendar?servico=banho`],
    ])('%s: indisponivel, sem pedir a lista', async (_label, route) => {
      renderBooking(route);

      expect(await screen.findByText('Este serviço não está mais disponível.')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Voltar para a loja' })).toHaveAttribute('href', `/lojas/${STORE_ID}`);
      expect(listServices).not.toHaveBeenCalled();
    });

    it.each([
      ['fora da lista da loja', async () => ({ ...serviceWith(), items: [] })],
      ['loja que sumiu', () => Promise.reject(apiError(404, 'STORE_NOT_FOUND'))],
      ['400', () => Promise.reject(apiError(400, 'MALFORMED_REQUEST'))],
    ])('%s: "Este servico nao esta mais disponivel."', async (_label, implementation) => {
      listServices.mockImplementation(implementation as never);
      renderBooking();

      expect(await screen.findByText('Este serviço não está mais disponível.')).toBeInTheDocument();
    });

    it('outra falha: ErrorState com "Tentar novamente" que busca de novo', async () => {
      listServices.mockRejectedValueOnce(apiError(500, 'INTERNAL_ERROR', 'Erro do servidor.'));
      renderBooking();

      const alert = await screen.findByRole('alert');
      await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(screen.getByText('Loja Demo Pet App · Banho')).toBeInTheDocument();
    });
  });

  describe('passo 1: pet e profissional', () => {
    it('porte nao aceito: cartao desabilitado com o motivo ligado; dica dos portes', async () => {
      listServices.mockResolvedValue(serviceWith(['SMALL', 'MID']));
      renderBooking();
      await title('Para quem é o agendamento?');

      expect(await screen.findByRole('group', { name: 'Pet' })).toHaveAccessibleDescription('Este serviço atende porte pequeno e médio.');
      expect(thor()).toBeDisabled();
      expect(thor()).toHaveAccessibleDescription('Este serviço não atende porte grande');
      expect(mel()).toBeEnabled();
    });

    it('todos os portes: sem dica; "Cadastrar outro pet" leva a /pets/novo com a volta para este passo', async () => {
      renderBooking();
      await title('Para quem é o agendamento?');

      expect(await screen.findByRole('group', { name: 'Pet' })).not.toHaveAccessibleDescription();
      expect(screen.getByRole('link', { name: 'Cadastrar outro pet' })).toHaveAttribute('href', '/pets/novo');
    });

    it('nenhum pet compativel: estado vazio com "Cadastrar pet" acima dos cartoes desabilitados', async () => {
      listServices.mockResolvedValue(serviceWith(['MID']));
      renderBooking();

      const empty = await screen.findByRole('heading', { level: 2, name: 'Nenhum pet compatível' });
      // A dica dos portes aparece uma vez só (no estado vazio), não de novo no grupo
      expect(screen.getAllByText('Este serviço atende porte médio.')).toHaveLength(1);
      expect(screen.getByRole('group', { name: 'Pet' })).not.toHaveAccessibleDescription();
      expect(screen.getByRole('link', { name: 'Cadastrar pet' })).toHaveAttribute('href', '/pets/novo');
      expect(empty.compareDocumentPosition(thor()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(thor()).toBeDisabled();
      expect(mel()).toBeDisabled();
      expect(screen.queryByRole('link', { name: 'Cadastrar outro pet' })).not.toBeInTheDocument();
    });

    it('ON com 2+: grupo "Profissional" com "Sem preferencia" primeiro, nada marcado', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [rodrigo, carla] });
      renderBooking();

      const group = await screen.findByRole('group', { name: 'Profissional' });
      const radios = within(group).getAllByRole('radio');
      expect(radios.map((radio) => radio.getAttribute('value'))).toEqual(['any', rodrigo.id, carla.id]);
      expect(radios[0]).toHaveAccessibleName('Sem preferência Qualquer profissional disponível');
      expect(radios.some((radio) => (radio as HTMLInputElement).checked)).toBe(false);
    });

    it.each([
      ['ON com 1: sem grupo, escolhido sozinho', { professional_mode: 'ON', items: [carla] }, { kind: 'chosen', id: carla.id, name: 'Carla' }],
      ['OFF: sem grupo, sem escolha', { professional_mode: 'OFF', items: [] }, { kind: 'none' }],
    ])('%s', async (_label, response, expected) => {
      listProfessionals.mockResolvedValue(response);
      renderBooking();
      await screen.findByRole('group', { name: 'Pet' });

      await waitFor(() => expect(draft()?.professional).toEqual(expected));
      expect(screen.queryByRole('group', { name: 'Profissional' })).not.toBeInTheDocument();
      if (expected.kind === 'chosen') expect(screen.getAllByText('Carla').length).toBeGreaterThan(0);
    });

    it('falha da lista de profissionais: segue sem escolha', async () => {
      listProfessionals.mockRejectedValue(apiError(500, 'INTERNAL_ERROR'));
      renderBooking();
      await screen.findByRole('group', { name: 'Pet' });

      await waitFor(() => expect(draft()?.professional).toEqual({ kind: 'none' }));
      expect(screen.queryByRole('group', { name: 'Profissional' })).not.toBeInTheDocument();
    });

    it('ON com 0: "Nenhum profissional disponivel para este servico"', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [] });
      renderBooking();

      expect(await screen.findByRole('heading', { name: 'Nenhum profissional disponível para este serviço' })).toBeInTheDocument();
    });

    it('Continuar incompleto nao navega: foco no primeiro grupo que falta, com a mensagem ligada', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [rodrigo, carla] });
      renderBooking();
      const user = userEvent.setup();
      await screen.findByRole('group', { name: 'Profissional' });

      await user.click(continueButton());

      expect(thor()).toHaveFocus();
      expect(screen.getByRole('group', { name: 'Pet' })).toHaveAccessibleDescription('Escolha um pet.');
      expect(fullPath()).toBe(BASE);

      await user.click(thor());
      await user.click(continueButton());

      expect(screen.getByRole('radio', { name: /^Sem preferência/ })).toHaveFocus();
      expect(screen.getByRole('group', { name: 'Profissional' })).toHaveAccessibleDescription('Escolha um profissional.');
      expect(screen.getByRole('group', { name: 'Pet' })).not.toHaveAccessibleDescription();
      expect(fullPath()).toBe(BASE);
    });

    it('passo completo: Continuar empurra passo=horario e o foco vai ao h1', async () => {
      renderBooking();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('radio', { name: /^Thor/ }));

      await user.click(continueButton());

      expect(fullPath()).toBe(STEP2);
      expect(await title('Escolha o dia e o horário')).toHaveFocus();
      expect(screen.getByText('Thor · Banho · 45 min')).toBeInTheDocument();
    });

    it('"Cadastrar outro pet" e Cancelar voltam ao passo com o rascunho', async () => {
      renderBooking();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('radio', { name: /^Thor/ }));

      await user.click(screen.getByRole('link', { name: 'Cadastrar outro pet' }));
      expect(await title('Cadastrar pet')).toBeInTheDocument();
      await user.click(screen.getByRole('link', { name: 'Cancelar' }));

      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(fullPath()).toBe(BASE);
      expect(await screen.findByRole('radio', { name: /^Thor/ })).toBeChecked();
    });
  });

  describe('passo 2: dia e horário', () => {
    it('primeiro dia com horario escolhido sozinho; horarios por periodo; anuncio da contagem', async () => {
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);

      const day = await screen.findByRole('radio', { name: 'sábado, 5 de dezembro, 3 horários' });
      expect(day).toBeChecked();
      expect(screen.getByRole('radio', { name: 'terça-feira, 1 de dezembro, sem horários' })).toBeDisabled();
      expect(screen.getByRole('group', { name: 'Manhã' })).toBeInTheDocument();
      expect(screen.getByRole('group', { name: 'Tarde' })).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Noite' })).not.toBeInTheDocument();
      expect(screen.getAllByRole('radio', { name: /, sábado, 5 de dezembro$/ }).some((radio) => (radio as HTMLInputElement).checked)).toBe(false);
      expect(status('3 horários em 5 de dezembro')).toBeDefined();
      expect(screen.getByText('Horários de Brasília.')).toBeInTheDocument();
    });

    it('enquanto carrega: anuncia "Carregando horarios" na regiao sempre montada', async () => {
      hydrate({ date: null, slot: null });
      getAvailability.mockReturnValue(new Promise(() => undefined));
      renderBooking(STEP2);
      await title('Escolha o dia e o horário');

      expect(status('Carregando horários')).toBeDefined();
    });

    it('busca automatica: paginas vazias seguidas ate achar um dia livre (2 GETs)', async () => {
      slotsByDate = { '2026-12-20': [slotDto('2026-12-20', '09:00')] };
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);

      expect(await screen.findByRole('radio', { name: 'domingo, 20 de dezembro, 1 horário' })).toBeChecked();
      expect(getAvailability.mock.calls.map(([params]) => [params.from, params.to, params.professionalId])).toEqual([
        ['2026-12-01', '2026-12-15', null],
        ['2026-12-16', '2026-12-30', null],
      ]);
    });

    it('nada livre em 60 dias: 4 GETs e "Sem horarios nos proximos 60 dias" com "Escolher outro profissional" (choose)', async () => {
      slotsByDate = {};
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [rodrigo, carla] });
      hydrate({ professional: { kind: 'chosen', id: carla.id, name: 'Carla' }, date: null, slot: null });
      renderBooking(STEP2);

      expect(await screen.findByRole('heading', { name: 'Sem horários nos próximos 60 dias' })).toBeInTheDocument();
      expect(getAvailability).toHaveBeenCalledTimes(4);
      expect(getAvailability.mock.calls[0][0].professionalId).toBe(carla.id);
      await userEvent.click(screen.getByRole('button', { name: 'Escolher outro profissional' }));
      expect(fullPath()).toBe(BASE);
    });

    it('horario em que o pet ja esta ocupado some; dia que fica sem nada vira "Sem horarios"', async () => {
      slotsByDate = { '2026-12-05': [slotDto('2026-12-05', '09:00')], '2026-12-06': [slotDto('2026-12-06', '10:00')] };
      const busy = slotDto('2026-12-05', '09:30');
      listPetUpcoming.mockResolvedValue({
        items: [{ id: 'a1b20000-0000-4000-8000-000000000001', status: 'SCHEDULED', starts_at: busy.starts_at, ends_at: busy.ends_at, pet: { id: PET_ID } }],
        page: 0,
        size: 50,
        total_items: 1,
        total_pages: 1,
      });
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);

      expect(await screen.findByRole('radio', { name: 'domingo, 6 de dezembro, 1 horário' })).toBeChecked();
      expect(screen.getByRole('radio', { name: 'sábado, 5 de dezembro, sem horários' })).toBeDisabled();
      expect(listPetUpcoming).toHaveBeenCalledWith(PET_ID, 0, 50);
    });

    it('falha da agenda do pet: sem filtro e sem erro na tela', async () => {
      slotsByDate = { '2026-12-05': [slotDto('2026-12-05', '09:00')] };
      listPetUpcoming.mockRejectedValue(apiError(404, 'PET_NOT_FOUND'));
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);

      expect(await screen.findByRole('radio', { name: 'sábado, 5 de dezembro, 1 horário' })).toBeChecked();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('"Mostrar mais dias": erro em linha com "Tentar novamente", depois carrega e anuncia', async () => {
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);
      const user = userEvent.setup();
      await screen.findByRole('radio', { name: /5 de dezembro, 3 horários/ });
      getAvailability.mockRejectedValueOnce(apiError(null, 'NETWORK_ERROR', 'Sem conexão com a internet.'));

      await user.click(screen.getByRole('button', { name: 'Mostrar mais dias' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com a internet.');
      const retry = screen.getByRole('button', { name: 'Tentar novamente' });
      expect(retry).toHaveAccessibleDescription('Sem conexão com a internet.');
      await user.click(retry);

      expect(await screen.findByRole('radio', { name: /16 de dezembro/ })).toBeInTheDocument();
      expect(status('Mais dias carregados')).toBeDefined();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('PROFESSIONAL_NOT_FOUND: limpa o profissional, busca a lista de novo e volta ao passo 1 com o aviso', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [rodrigo, carla] });
      getAvailability.mockRejectedValue(apiError(404, 'PROFESSIONAL_NOT_FOUND'));
      hydrate({ professional: { kind: 'chosen', id: carla.id, name: 'Carla' }, date: null, slot: null });
      renderBooking(STEP2);

      expect(await title('Para quem é o agendamento?')).toHaveFocus();
      expect(fullPath()).toBe(BASE);
      expect(status('O profissional escolhido não está mais disponível. Escolha outro.')).toBeDefined();
      expect(draft()?.professional).toBeNull();
      expect(listProfessionals).toHaveBeenCalledTimes(2);
      expect(thor()).toBeChecked();
    });

    it('loja ou servico que sumiu no passo 2: indisponivel', async () => {
      getAvailability.mockRejectedValue(apiError(404, 'SERVICE_NOT_FOUND'));
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);

      expect(await screen.findByText('Este serviço não está mais disponível.')).toBeInTheDocument();
    });

    it('outra falha sem dados: ErrorState que busca disponibilidade e agenda de novo', async () => {
      getAvailability.mockRejectedValueOnce(apiError(500, 'INTERNAL_ERROR', 'Erro do servidor.'));
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);

      const alert = await screen.findByRole('alert');
      await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

      expect(await screen.findByRole('radio', { name: /5 de dezembro, 3 horários/ })).toBeChecked();
      expect(listPetUpcoming).toHaveBeenCalledTimes(2);
    });

    it('Continuar sem horario: foco no grupo "Horario" com a mensagem; com horario vai ao passo 3', async () => {
      hydrate({ date: null, slot: null });
      renderBooking(STEP2);
      const user = userEvent.setup();
      await screen.findByRole('radio', { name: /5 de dezembro, 3 horários/ });

      await user.click(continueButton());

      expect(screen.getByRole('radio', { name: '09:00, sábado, 5 de dezembro' })).toHaveFocus();
      expect(screen.getByRole('group', { name: 'Horário' })).toHaveAccessibleDescription('Escolha um horário.');

      await user.click(screen.getByRole('radio', { name: '10:30, sábado, 5 de dezembro' }));
      expect(screen.getByText('Sáb, 5 dez · 10:30', { selector: 'span' })).toBeInTheDocument();
      await user.click(continueButton());

      expect(fullPath()).toBe(STEP3);
      expect(await title('Confira e confirme')).toHaveFocus();
      expect(screen.getByRole('textbox', { name: 'Observações para a loja (opcional)' })).toBeInTheDocument();
    });
  });

  describe('recarga, link direto e histórico', () => {
    it('passo=horario com rascunho valido mantem o horario, sem aviso', async () => {
      hydrate();
      renderBooking(STEP2);

      expect(await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' })).toBeChecked();
      expect(fullPath()).toBe(STEP2);
      expect(screen.queryByText('Algumas escolhas mudaram. Confira e continue.')).not.toBeInTheDocument();
    });

    it('horario guardado que sumiu: sai e o aviso aparece; o dia fica', async () => {
      const gone = slotDto('2026-12-05', '11:00');
      hydrate({ slot: { startsAt: gone.starts_at, endsAt: gone.ends_at, localTime: '11:00' } });
      renderBooking(STEP3);

      expect(await title('Escolha o dia e o horário')).toBeInTheDocument();
      expect(fullPath()).toBe(STEP2);
      expect(await screen.findByText('Algumas escolhas mudaram. Confira e continue.')).toBeInTheDocument();
      expect(screen.getByRole('radio', { name: /5 de dezembro, 3 horários/ })).toBeChecked();
      expect(draft()?.slot).toBeNull();
    });

    it('rascunho vazio em passo=horario: volta ao passo 1 sem aviso', async () => {
      renderBooking(STEP2);

      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(fullPath()).toBe(BASE);
      expect(screen.queryByText('Algumas escolhas mudaram. Confira e continue.')).not.toBeInTheDocument();
      expect(getAvailability).not.toHaveBeenCalled();
    });

    it('pet guardado que nao e mais aceito: sai com o aviso e volta ao passo 1', async () => {
      listServices.mockResolvedValue(serviceWith(['SMALL']));
      hydrate();
      renderBooking(STEP2);

      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(await screen.findByText('Algumas escolhas mudaram. Confira e continue.')).toBeInTheDocument();
      expect(draft()?.petId).toBeNull();
    });

    it.each([
      ['rascunho vazio', false],
      ['rascunho completo', true],
    ])('pets em erro no passo 2 (%s): volta ao passo 1 com o erro e o "Tentar novamente"; o rascunho fica', async (_label, withDraft) => {
      listPets.mockRejectedValueOnce(apiError(null, 'NETWORK_ERROR', 'Sem conexão com a internet.'));
      if (withDraft) hydrate();
      renderBooking(STEP2);

      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(fullPath()).toBe(BASE);
      expect(screen.queryByText('Carregando horários')).not.toBeInTheDocument();
      expect(screen.queryByText('Algumas escolhas mudaram. Confira e continue.')).not.toBeInTheDocument();
      expect(draft()?.petId ?? null).toBe(withDraft ? PET_ID : null);
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Sem conexão com a internet.');

      await userEvent.click(within(alert).getByRole('button', { name: 'Tentar novamente' }));

      expect(await screen.findByRole('radio', { name: /^Thor/ })).toBeInTheDocument();
      expect((thor() as HTMLInputElement).checked).toBe(withDraft);
    });

    it('passo=confirmar com rascunho completo: resumo do passo 3, sem aviso', async () => {
      hydrate();
      renderBooking(STEP3);

      expect(await title('Confira e confirme')).toBeInTheDocument();
      expect(screen.getByText('Sábado, 5 de dezembro · 10:30 às 11:15')).toBeInTheDocument();
      expect(screen.getAllByText('Sáb, 5 dez · 10:30').length).toBeGreaterThan(0);
      expect(status('Algumas escolhas mudaram. Confira e continue.')).toBeUndefined();
    });

    it('Voltar do navegador entre passos mantem as escolhas; Voltar do topo vira history back', async () => {
      renderBooking();
      const user = userEvent.setup();
      await user.click(await screen.findByRole('radio', { name: /^Thor/ }));
      await user.click(continueButton());
      await user.click(await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' }));

      await user.click(screen.getByRole('button', { name: BACK_LABEL }));

      expect(await title('Para quem é o agendamento?')).toHaveFocus();
      expect(thor()).toBeChecked();
      expect(draft()?.slot?.localTime).toBe('10:30');

      await user.click(continueButton());
      await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' });
      // Voltar do topo (o 1º "Voltar") com o passo 2 vindo de um push do passo 1: history back
      await user.click(screen.getAllByRole('button', { name: 'Voltar' })[0]);
      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(fullPath()).toBe(BASE);
    });

    it('link direto no passo 2: Voltar do topo troca (replace) para o passo 1; no passo 1 vai para a loja', async () => {
      hydrate();
      renderBooking(STEP2);
      const user = userEvent.setup();
      await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' });

      await user.click(screen.getAllByRole('button', { name: 'Voltar' })[0]);
      expect(await title('Para quem é o agendamento?')).toBeInTheDocument();
      expect(fullPath()).toBe(BASE);

      await user.click(screen.getByRole('button', { name: 'Voltar' }));
      expect(await title('Loja')).toBeInTheDocument();
      expect(draft()?.petId).toBe(PET_ID);
    });

    it('Sair do agendamento apaga o rascunho e vai para a loja', async () => {
      hydrate();
      renderBooking(STEP2);
      await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' });

      await userEvent.click(screen.getByRole('button', { name: 'Sair do agendamento' }));

      expect(await title('Loja')).toBeInTheDocument();
      expect(draft()).toBeNull();
    });
  });

  describe('estrutura', () => {
    it('barra do topo, indicador de passos e resumo', async () => {
      hydrate();
      renderBooking(STEP2);
      await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' });

      expect(screen.getByText('Passo 2 de 3')).toBeInTheDocument();
      const steps = within(screen.getByRole('list', { name: 'Etapas do agendamento' })).getAllByRole('listitem');
      expect(steps[1]).toHaveAttribute('aria-current', 'step');
      const summary = screen.getByRole('complementary', { name: 'Resumo' });
      expect(within(summary).getByText('Loja Demo Pet App')).toBeInTheDocument();
      expect(within(summary).getByText('Thor')).toBeInTheDocument();
      expect(within(summary).queryByText('Profissional')).not.toBeInTheDocument();
      expect(within(summary).getByText('R$ 54,90')).toBeInTheDocument();
      expect(within(summary).getByRole('button', { name: 'Voltar' })).toBeInTheDocument();
      // Barra de ação: último filho da página (sticky ocupa a própria altura e nunca cobre o conteúdo)
      const page = screen.getByRole('region', { name: 'Escolha o dia e o horário' });
      expect(within(page.lastElementChild as HTMLElement).getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
      expect(within(page.lastElementChild as HTMLElement).getByText('Sáb, 5 dez · 10:30')).toBeInTheDocument();
    });
  });
});
