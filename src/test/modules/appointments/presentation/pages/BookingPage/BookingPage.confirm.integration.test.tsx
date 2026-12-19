import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError, type ApiErrorDetail } from '@/data/datasource/api-error';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { meDatasource } from '@/data/datasource/me-datasource';
import { petsDatasource } from '@/data/datasource/pets-datasource';
import type { MeDto } from '@/data/dtos/me-dto';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { meKeys } from '@/data/queries/me-keys';
import { toUser } from '@/data/repository/me-repository';
import { bookingDatasource } from '@/modules/appointments/data/datasource/booking-datasource';
import type { SlotDto } from '@/modules/appointments/data/dtos/availability-dto';
import type { ProfessionalDto } from '@/modules/appointments/data/dtos/professional-dto';
import { availabilityKeys } from '@/modules/appointments/data/queries/availability-keys';
import { BookingConfirmedPage } from '@/modules/appointments/presentation/pages/BookingConfirmedPage/BookingConfirmedPage';
import { BookingPage } from '@/modules/appointments/presentation/pages/BookingPage/BookingPage';
import { addDaysToIsoDate } from '@/shared/utils/iso-date';
import { saoPauloLocalToInstant } from '@/shared/utils/sao-paulo-time';
import { useBookingDraftStore, type BookingDraft } from '@/store/use-booking-draft-store';
import { APPOINTMENT_ID, appointmentDto, CONFLICT_APPOINTMENT_ID } from '@/test/support/appointments';
import { LocationProbe } from '@/test/support/location-probe';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { OTHER_PET_ID, otherPetDto, PET_ID, petDto } from '@/test/support/pets';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerMeDto } from '@/test/support/session';
import { SERVICE_ID, serviceDto, STORE_ID } from '@/test/support/stores';

// Passo 3 do agendamento (WC-017) com datasources falsos, MemoryRouter e relógio em 2026-12-01 09:00 de SP
vi.mock('@/data/datasource/me-datasource');
vi.mock('@/data/datasource/pets-datasource');
vi.mock('@/data/datasource/appointments-datasource');
vi.mock('@/modules/appointments/data/datasource/booking-datasource');

const getMe = vi.mocked(meDatasource.get);
const listPets = vi.mocked(petsDatasource.list);
const listServices = vi.mocked(bookingDatasource.listServices);
const listProfessionals = vi.mocked(bookingDatasource.listProfessionals);
const getAvailability = vi.mocked(bookingDatasource.getAvailability);
const listPetUpcoming = vi.mocked(appointmentsDatasource.listPetUpcoming);
const createAppointment = vi.mocked(appointmentsDatasource.create);
const getAppointment = vi.mocked(appointmentsDatasource.get);

const BASE = `/lojas/${STORE_ID}/agendar?servico=${SERVICE_ID}`;
const STEP2 = `${BASE}&passo=horario`;
const STEP3 = `${BASE}&passo=confirmar`;
const CONFIRMED = `/agenda/${APPOINTMENT_ID}/confirmado`;
const NOTE_LABEL = 'Observações para a loja (opcional)';
const readyDto: MeDto = { ...customerMeDto, email_verified: true, pet_ids: [PET_ID, OTHER_PET_ID] };
const carla: ProfessionalDto = { id: '9f0f0000-0000-4000-8000-000000000001', name: 'Carla', image_url: null };
const rodrigo: ProfessionalDto = { id: '9f0f0000-0000-4000-8000-000000000002', name: 'Rodrigo', image_url: null };

const apiError = (status: number | null, code: string, message = 'Erro.', extra: Partial<ApiError> = {}) =>
  new ApiError({ status, code, message, ...extra });

function slotDto(date: string, localTime: string): SlotDto {
  const startsAt = saoPauloLocalToInstant(date, localTime) ?? '';
  const endsAt = new Date(Date.parse(startsAt) + 45 * 60_000).toISOString().replace('.000Z', 'Z');
  return { starts_at: startsAt, ends_at: endsAt, local_time: localTime };
}

const SLOT = slotDto('2026-12-05', '10:30');

function daysBetween(from: string, to: string): string[] {
  const days: string[] = [];
  for (let day = from; day <= to; day = addDaysToIsoDate(day, 1)) days.push(day);
  return days;
}

function renderBooking(route: string = STEP3) {
  const client = createTestClient();
  client.setQueryData(meKeys.detail(), toUser(readyDto));
  const view = renderWithProviders(
    <>
      <Routes>
        <Route path="/lojas/:storeId/agendar" element={<BookingPage />} />
        <Route path="/lojas/:storeId" element={<h1>Loja</h1>} />
        <Route path="/agenda/:appointmentId/confirmado" element={<BookingConfirmedPage />} />
      </Routes>
      <LocationProbe />
    </>,
    { route, client },
  );
  return { client, ...view };
}

function hydrate(patch: Partial<BookingDraft> = {}) {
  const store = useBookingDraftStore.getState();
  store.start(STORE_ID, SERVICE_ID);
  store.hydrate({
    storeId: STORE_ID,
    serviceId: SERVICE_ID,
    petId: PET_ID,
    professional: { kind: 'none' },
    date: '2026-12-05',
    slot: { startsAt: SLOT.starts_at, endsAt: SLOT.ends_at, localTime: '10:30' },
    note: '',
    ...patch,
  });
}

const draft = () => useBookingDraftStore.getState().draft;
const fullPath = () => `${screen.getByTestId('pathname').textContent}${screen.getByTestId('search').textContent}`;
const title = (name: string) => screen.findByRole('heading', { level: 1, name });
// [0] = coluna do resumo (≥ 1024), [1] = barra de ação (< 1024); só um aparece por largura (CSS)
const confirmButtons = () => screen.getAllByRole('button', { name: 'Confirmar agendamento' });
const noteField = () => screen.getByRole('textbox', { name: NOTE_LABEL });
const form = () => noteField().closest('form') as HTMLFormElement;
const statusWith = (text: string) => screen.getAllByRole('status').find((element) => element.textContent === text);

async function openStep3(route: string = STEP3) {
  const rendered = renderBooking(route);
  expect(await title('Confira e confirme')).toBeInTheDocument();
  return rendered;
}

async function confirmWith(user: ReturnType<typeof userEvent.setup>, failure: unknown) {
  createAppointment.mockRejectedValueOnce(failure);
  await user.click(confirmButtons()[1]);
}

describe('BookingPage passo 3 (integração)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
    useBookingDraftStore.getState().reset();
    getMe.mockResolvedValue(readyDto);
    listPets.mockResolvedValue([petDto, otherPetDto]);
    listServices.mockResolvedValue({ items: [serviceDto], page: 0, size: 50, total_items: 1, total_pages: 1 });
    listProfessionals.mockResolvedValue({ professional_mode: 'OFF', items: [] });
    listPetUpcoming.mockResolvedValue({ items: [], page: 0, size: 50, total_items: 0, total_pages: 0 });
    getAvailability.mockImplementation(async ({ from, to }) => ({
      time_zone: 'America/Sao_Paulo',
      days: daysBetween(from, to).map((date) => ({
        date,
        slots: date === '2026-12-05' ? [slotDto(date, '09:00'), SLOT, slotDto(date, '14:00')] : [],
      })),
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('resumo', () => {
    it('loja sem a escolha: servico + Alterar, quando (fim do ends_at), pet e valor; sem linha de profissional', async () => {
      hydrate();
      await openStep3();

      expect(screen.getByRole('heading', { level: 2, name: 'Banho' })).toBeInTheDocument();
      expect(screen.getByText('Loja Demo Pet App · 45 min')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Alterar escolhas' })).toHaveAttribute('href', BASE);
      const card = screen.getByText('Quando').closest('dl') as HTMLElement;
      const terms = within(card).getAllByRole('term').map((term) => term.textContent);
      const values = within(card).getAllByRole('definition').map((value) => value.textContent);
      expect(terms).toEqual(['Quando', 'Pet', 'Valor']);
      expect(values).toEqual(['Sábado, 5 de dezembro · 10:30 às 11:15', 'Thor · Golden Retriever, grande', 'R$\u00a054,90']);
      // Barra (< 1024): Total + preço + "Confirmar" (sufixo oculto); coluna (≥ 1024): Confirmar agendamento + Voltar
      expect(confirmButtons()).toHaveLength(2);
      expect(confirmButtons()[1]).toHaveTextContent('Confirmar agendamento');
      const aside = screen.getByRole('complementary', { name: 'Resumo' });
      expect(within(aside).getByRole('button', { name: 'Confirmar agendamento' })).toBe(confirmButtons()[0]);
      expect(within(aside).getByRole('button', { name: 'Voltar' })).toBeInTheDocument();
      // Barra de ação: último filho da página (sticky, nunca cobre a observação nem o erro)
      const bar = screen.getByRole('region', { name: 'Confira e confirme' }).lastElementChild as HTMLElement;
      expect(within(bar).getByRole('button', { name: 'Confirmar agendamento' })).toBe(confirmButtons()[1]);
      expect(within(bar).getByText('Total')).toBeInTheDocument();
    });

    it.each([
      ['escolhido', { kind: 'chosen', id: carla.id, name: 'Carla' } as const, 'Carla'],
      ['sem preferencia', { kind: 'any' } as const, 'Sem preferência'],
    ])('profissional %s: linha "Profissional" com %s', async (_label, professional, value) => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [carla, rodrigo] });
      hydrate({ professional });
      await openStep3();

      const row = screen.getAllByRole('term').find((term) => term.textContent === 'Profissional')?.parentElement;
      expect(within(row as HTMLElement).getByRole('definition')).toHaveTextContent(value);
    });

    it('Voltar da coluna vai ao passo 2 (replace sem o passo 2 antes no historico)', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      await user.click(within(screen.getByRole('complementary', { name: 'Resumo' })).getByRole('button', { name: 'Voltar' }));

      expect(await title('Escolha o dia e o horário')).toHaveFocus();
      expect(fullPath()).toBe(STEP2);
    });
  });

  describe('observação', () => {
    it('dica e contador ligados; maxLength 500; avisos ao cruzar 50, 10 e 0 restantes', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      expect(noteField()).toHaveAccessibleDescription('A loja lê antes do atendimento. 0/500');
      expect(noteField()).toHaveAttribute('maxLength', '500');

      await user.click(noteField());
      await user.paste('a'.repeat(449));
      expect(statusWith('Restam 50 caracteres.')).toBeUndefined();
      await user.type(noteField(), 'b');
      expect(statusWith('Restam 50 caracteres.')).toBeDefined();
      expect(noteField()).toHaveAccessibleDescription('A loja lê antes do atendimento. 450/500');

      await user.paste('c'.repeat(40));
      expect(statusWith('Restam 10 caracteres.')).toBeDefined();
      await user.paste('d'.repeat(10));
      expect(statusWith('Limite de 500 caracteres atingido.')).toBeDefined();
      expect(draft()?.note).toHaveLength(500);
    });

    it('o texto cru vai ao rascunho: sobrevive ao passo 2 e a recarga; Enter quebra a linha sem enviar', async () => {
      hydrate();
      const { unmount } = await openStep3();
      const user = userEvent.setup();

      await user.type(noteField(), '  Pelo embolado.{Enter}Medo de secador.  ');
      expect(createAppointment).not.toHaveBeenCalled();
      expect(draft()?.note).toBe('  Pelo embolado.\nMedo de secador.  ');

      await user.click(within(screen.getByRole('complementary', { name: 'Resumo' })).getByRole('button', { name: 'Voltar' }));
      await title('Escolha o dia e o horário');
      await user.click(screen.getAllByRole('button', { name: 'Continuar' })[0]);
      await title('Confira e confirme');
      expect(noteField()).toHaveValue('  Pelo embolado.\nMedo de secador.  ');

      unmount();
      await openStep3();
      expect(noteField()).toHaveValue('  Pelo embolado.\nMedo de secador.  ');
    });
  });

  describe('envio', () => {
    it('corpo so pelo mapper: starts_at do horario, sem professional_id para none, observacao aparada', async () => {
      createAppointment.mockResolvedValueOnce(appointmentDto());
      hydrate({ note: '  Cuidado com as orelhas.\n ' });
      await openStep3();

      await userEvent.click(confirmButtons()[1]);

      await waitFor(() => expect(createAppointment).toHaveBeenCalledTimes(1));
      expect(createAppointment.mock.calls[0][0]).toStrictEqual({
        service_id: SERVICE_ID,
        pet_id: PET_ID,
        starts_at: SLOT.starts_at,
        customer_note: 'Cuidado com as orelhas.',
      });
    });

    it('profissional escolhido manda professional_id; observacao em branco nao manda a chave', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [carla, rodrigo] });
      createAppointment.mockResolvedValueOnce(appointmentDto());
      hydrate({ professional: { kind: 'chosen', id: carla.id, name: 'Carla' }, note: '   ' });
      await openStep3();

      await userEvent.click(confirmButtons()[0]);

      await waitFor(() => expect(createAppointment).toHaveBeenCalledTimes(1));
      expect(createAppointment.mock.calls[0][0]).toStrictEqual({
        service_id: SERVICE_ID,
        pet_id: PET_ID,
        starts_at: SLOT.starts_at,
        professional_id: carla.id,
      });
    });

    it('sucesso com o refetch ja mostrando o agendamento novo (agenda do pet e horarios sem o slot): vai ao confirmado, sem aviso', async () => {
      hydrate({ note: 'Tem medo de secador.' });
      await openStep3();
      const created = appointmentDto({ starts_at: SLOT.starts_at, ends_at: SLOT.ends_at });
      // O que o backend devolve depois do 201: o pet ocupado às 10:30 e o horário fora da disponibilidade
      createAppointment.mockImplementationOnce(async () => {
        listPetUpcoming.mockResolvedValue({
          items: [{ id: APPOINTMENT_ID, status: 'SCHEDULED', starts_at: SLOT.starts_at, ends_at: SLOT.ends_at, pet: { id: PET_ID } }],
          page: 0,
          size: 50,
          total_items: 1,
          total_pages: 1,
        });
        getAvailability.mockImplementation(async ({ from, to }) => ({
          time_zone: 'America/Sao_Paulo',
          days: daysBetween(from, to).map((date) => ({
            date,
            slots: date === '2026-12-05' ? [slotDto(date, '09:00'), slotDto(date, '14:00')] : [],
          })),
        }));
        return created;
      });
      const agendaCalls = listPetUpcoming.mock.calls.length;
      const availabilityCalls = getAvailability.mock.calls.length;

      await userEvent.click(confirmButtons()[1]);

      expect(await title('Agendamento confirmado')).toBeInTheDocument();
      // Dá tempo a qualquer refetch atrasado e ao guarda (se ainda estivesse vivo) de trocar a URL
      await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(fullPath()).toBe(CONFIRMED);
      expect(screen.getByRole('heading', { level: 1, name: 'Agendamento confirmado' })).toBeInTheDocument();
      expect(screen.queryByText('Algumas escolhas mudaram. Confira e continue.')).not.toBeInTheDocument();
      // O refetch da invalidação aconteceu (a ordem do bug) e mesmo assim nada trocou a URL
      expect(listPetUpcoming.mock.calls.length).toBeGreaterThan(agendaCalls);
      expect(getAvailability.mock.calls.length).toBeGreaterThan(availabilityCalls);
      expect(draft()).toBeNull();
    });

    it('201 depois de o usuario sair da pagina: o rascunho (com a observacao) sai do armazenamento', async () => {
      let resolve: (dto: ReturnType<typeof appointmentDto>) => void = () => undefined;
      createAppointment.mockImplementationOnce(() => new Promise((done) => (resolve = done)));
      hydrate({ note: 'Tem medo de secador.' });
      const { unmount } = await openStep3();

      await userEvent.click(confirmButtons()[1]);
      await waitFor(() => expect(createAppointment).toHaveBeenCalled());
      unmount();
      expect(draft()?.note).toBe('Tem medo de secador.');

      await act(async () => resolve(appointmentDto()));

      expect(draft()).toBeNull();
      expect(window.sessionStorage.getItem('petapp.booking-draft')).toBeNull();
    });

    it('enquanto envia: os dois Confirmar com aria-busy (focaveis), "Confirmando agendamento"; dois envios = 1 requisicao', async () => {
      let resolve: (dto: ReturnType<typeof appointmentDto>) => void = () => undefined;
      createAppointment.mockImplementationOnce(() => new Promise((done) => (resolve = done)));
      hydrate();
      await openStep3();

      act(() => {
        fireEvent.submit(form());
        fireEvent.submit(form());
      });

      await waitFor(() => expect(createAppointment).toHaveBeenCalled());
      expect(createAppointment).toHaveBeenCalledTimes(1);
      for (const button of confirmButtons()) {
        expect(button).toHaveAttribute('aria-busy', 'true');
        expect(button).toHaveAttribute('aria-disabled', 'true');
        expect(button).toBeEnabled();
      }
      expect(statusWith('Confirmando agendamento')).toBeDefined();

      await act(async () => resolve(appointmentDto()));
      expect(await title('Agendamento confirmado')).toBeInTheDocument();
    });

    it('sucesso: substitui o passo 3 pelo confirmado, grava o detalhe, invalida listas e horarios e apaga o rascunho', async () => {
      createAppointment.mockResolvedValueOnce(appointmentDto({ customer_note: 'Pelo embolado.' }));
      hydrate({ note: 'Pelo embolado.' });
      const { client } = await openStep3();
      const invalidate = vi.spyOn(client, 'invalidateQueries');

      await userEvent.click(confirmButtons()[1]);

      expect(await title('Agendamento confirmado')).toHaveFocus();
      expect(fullPath()).toBe(CONFIRMED);
      expect(client.getQueryData(appointmentsKeys.detail(APPOINTMENT_ID))).toMatchObject({ id: APPOINTMENT_ID });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: appointmentsKeys.lists() });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: availabilityKeys.service(STORE_ID, SERVICE_ID) });
      expect(getAppointment).not.toHaveBeenCalled();
      expect(draft()).toBeNull();
      await expectNoSecretsInMutationCache(client);
    });
  });

  describe('segundo envio depois de um erro que muda de passo (a trava do envio solta)', () => {
    async function confirmAgainAndLand(user: ReturnType<typeof userEvent.setup>) {
      await title('Confira e confirme');
      for (const button of confirmButtons()) {
        expect(button).not.toHaveAttribute('aria-busy');
        expect(button).not.toHaveAttribute('aria-disabled');
      }
      expect(statusWith('Confirmando agendamento')).toBeUndefined();
      createAppointment.mockResolvedValueOnce(appointmentDto());
      await user.click(confirmButtons()[1]);
      expect(await title('Agendamento confirmado')).toBeInTheDocument();
      expect(fullPath()).toBe(CONFIRMED);
      expect(createAppointment).toHaveBeenCalledTimes(2);
    }

    const continueStep = () => screen.getAllByRole('button', { name: 'Continuar' })[0];

    it('SLOT_UNAVAILABLE → passo 2 → outro horario → passo 3 → o 2º POST chega ao confirmado', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      await confirmWith(user, apiError(409, 'SLOT_UNAVAILABLE', 'Esse horário não está mais disponível.'));
      await title('Escolha o dia e o horário');
      await user.click(await screen.findByRole('radio', { name: '14:00, sábado, 5 de dezembro' }));
      await user.click(continueStep());

      await confirmAgainAndLand(user);
      expect(createAppointment.mock.calls[1][0]).toMatchObject({ starts_at: slotDto('2026-12-05', '14:00').starts_at });
    });

    it('PROFESSIONAL_NOT_FOUND → passo 1 → outro profissional → horario → passo 3 → o 2º POST chega ao confirmado', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [carla, rodrigo] });
      hydrate({ professional: { kind: 'chosen', id: carla.id, name: 'Carla' } });
      await openStep3();
      const user = userEvent.setup();

      await confirmWith(user, apiError(404, 'PROFESSIONAL_NOT_FOUND', 'Profissional não encontrado.'));
      await title('Para quem é o agendamento?');
      await user.click(await screen.findByRole('radio', { name: /^Rodrigo/ }));
      await user.click(continueStep());
      await user.click(await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' }));
      await user.click(continueStep());

      await confirmAgainAndLand(user);
      expect(createAppointment.mock.calls[1][0]).toMatchObject({ professional_id: rodrigo.id });
    });

    it('PET_SIZE_NOT_ACCEPTED → passo 1 → outro pet → horario → passo 3 → o 2º POST chega ao confirmado', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      await confirmWith(user, apiError(422, 'PET_SIZE_NOT_ACCEPTED', 'Este serviço não atende pets de porte grande.'));
      await title('Para quem é o agendamento?');
      await user.click(await screen.findByRole('radio', { name: /^Mel/ }));
      await user.click(continueStep());
      await user.click(await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' }));
      await user.click(continueStep());

      await confirmAgainAndLand(user);
      expect(createAppointment.mock.calls[1][0]).toMatchObject({ pet_id: OTHER_PET_ID });
    });

    it('conflito → "Escolher outro horario" → passo 2 sem o horario → outro horario → o 2º POST chega ao confirmado', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      await confirmWith(user, apiError(409, 'PET_SCHEDULE_CONFLICT', 'Ocupado.'));
      await user.click(await screen.findByRole('button', { name: 'Escolher outro horário' }));

      expect(await title('Escolha o dia e o horário')).toHaveFocus();
      expect(fullPath()).toBe(STEP2);
      expect(draft()?.slot).toBeNull();
      expect(screen.getByRole('radio', { name: '10:30, sábado, 5 de dezembro' })).not.toBeChecked();
      await user.click(screen.getByRole('radio', { name: '09:00, sábado, 5 de dezembro' }));
      await user.click(continueStep());

      await confirmAgainAndLand(user);
    });
  });

  describe('erros, na ordem', () => {
    const notMet = (details: ApiErrorDetail[]) =>
      apiError(403, 'ACCOUNT_REQUIREMENTS_NOT_MET', 'Complete seu cadastro para continuar.', { details });

    it('1a. 403 com itens: checklist com as linhas; Continuar fecha e devolve o foco ao Confirmar, sem reenviar', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();
      // O /me refeito pelo 403 chega depois dele (só um /me mais novo conclui as linhas)
      let resolveMe: (dto: MeDto) => void = () => undefined;
      getMe.mockImplementationOnce(() => new Promise((resolve) => (resolveMe = resolve)));

      await confirmWith(user, notMet([
        { field: 'email_verified', message: 'Confirme seu e-mail.' },
        { field: 'pets', message: 'Cadastre um pet.' },
      ]));

      const dialog = await screen.findByRole('dialog', { name: 'Falta pouco para agendar' });
      expect(within(dialog).getAllByRole('listitem')).toHaveLength(2);
      vi.setSystemTime(new Date('2026-12-01T12:00:05Z'));
      await act(async () => resolveMe(readyDto));
      // O /me refeito diz que está tudo pronto: Continuar libera
      const continueButton = await within(dialog).findByRole('button', { name: 'Continuar' });
      await waitFor(() => expect(continueButton).not.toHaveAttribute('aria-disabled', 'true'));
      await user.click(continueButton);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(confirmButtons()[1]).toHaveFocus();
      expect(createAppointment).toHaveBeenCalledTimes(1);
    });

    it('1b. 403 sem itens: FormAlert com a mensagem do servidor, sem checklist', async () => {
      hydrate();
      await openStep3();

      await confirmWith(userEvent.setup(), notMet([]));

      expect(await screen.findByRole('alert')).toHaveTextContent('Complete seu cadastro para continuar.');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('2a. 409 PET_SCHEDULE_CONFLICT: mensagem com o conflito, "Ver agendamento", invalida horarios e agenda do pet', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();
      const conflict = {
        appointment_id: CONFLICT_APPOINTMENT_ID,
        store: { id: STORE_ID, name: 'Pet Shop Amigo Fiel' },
        starts_at: '2026-12-05T13:00:00Z',
        ends_at: '2026-12-05T14:00:00Z',
      };
      const availabilityCalls = getAvailability.mock.calls.length;
      const agendaCalls = listPetUpcoming.mock.calls.length;

      await confirmWith(
        user,
        apiError(409, 'PET_SCHEDULE_CONFLICT', 'Seu pet já tem um agendamento nesse horário.', {
          rawDetails: [{ field: 'starts_at', message: 'x', conflict }],
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Thor já tem um agendamento das 10:00 às 11:00 na loja Pet Shop Amigo Fiel. Escolha outro horário.',
      );
      expect(screen.getByRole('link', { name: 'Ver agendamento' })).toHaveAttribute('href', `/agenda/${CONFLICT_APPOINTMENT_ID}`);
      expect(confirmButtons()[1]).toHaveFocus();
      await waitFor(() => expect(getAvailability.mock.calls.length).toBeGreaterThan(availabilityCalls));
      await waitFor(() => expect(listPetUpcoming.mock.calls.length).toBeGreaterThan(agendaCalls));

      await user.click(screen.getByRole('button', { name: 'Escolher outro horário' }));
      expect(await title('Escolha o dia e o horário')).toHaveFocus();
      expect(draft()?.slot).toBeNull();
      expect(draft()?.date).toBe('2026-12-05');
    });

    it('2b. conflito ilegivel: texto generico, sem "Ver agendamento"', async () => {
      hydrate();
      await openStep3();

      await confirmWith(userEvent.setup(), apiError(409, 'PET_SCHEDULE_CONFLICT', 'Ocupado.', { rawDetails: [{ conflict: 'x' }] }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Thor já tem um agendamento nesse horário. Escolha outro horário.');
      expect(screen.queryByRole('link', { name: 'Ver agendamento' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Escolher outro horário' })).toBeInTheDocument();
    });

    it('3. 409 SLOT_UNAVAILABLE: passo 2 (history back) com o aviso do servidor, horario apagado, horarios buscados de novo', async () => {
      hydrate();
      renderBooking(STEP2);
      const user = userEvent.setup();
      await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' });
      await user.click(screen.getAllByRole('button', { name: 'Continuar' })[0]);
      await title('Confira e confirme');
      const availabilityCalls = getAvailability.mock.calls.length;

      await confirmWith(user, apiError(409, 'SLOT_UNAVAILABLE', 'Esse horário não está mais disponível. Escolha outro horário.'));

      expect(await title('Escolha o dia e o horário')).toHaveFocus();
      expect(fullPath()).toBe(STEP2);
      expect(statusWith('Esse horário não está mais disponível. Escolha outro horário.')).toBeDefined();
      expect(statusWith('Algumas escolhas mudaram. Confira e continue.')).toBeUndefined();
      expect(draft()?.slot).toBeNull();
      await waitFor(() => expect(getAvailability.mock.calls.length).toBeGreaterThan(availabilityCalls));
      // Avançar não volta ao passo 3 com o erro: o history back deixou a entrada do passo 3 à frente, e a escolha some
      await user.click(screen.getByRole('radio', { name: '14:00, sábado, 5 de dezembro' }));
      expect(statusWith('Esse horário não está mais disponível. Escolha outro horário.')).toBeUndefined();
    });

    it('3b. SLOT_UNAVAILABLE e o dia ficou sem horario: o guarda apaga o dia, mas o aviso continua o do servidor', async () => {
      hydrate();
      await openStep3();
      // A busca de novo dos horários não traz mais nada em 5/12 (só em 7/12)
      getAvailability.mockImplementation(async ({ from, to }) => ({
        time_zone: 'America/Sao_Paulo',
        days: daysBetween(from, to).map((date) => ({ date, slots: date === '2026-12-07' ? [slotDto(date, '19:00')] : [] })),
      }));

      await confirmWith(userEvent.setup(), apiError(409, 'SLOT_UNAVAILABLE', 'Esse horário não está mais disponível.'));

      expect(await title('Escolha o dia e o horário')).toBeInTheDocument();
      await waitFor(() => expect(draft()?.date).toBe('2026-12-07'));
      expect(statusWith('Esse horário não está mais disponível.')).toBeDefined();
      expect(statusWith('Algumas escolhas mudaram. Confira e continue.')).toBeUndefined();
    });

    it('4. 404 PROFESSIONAL_NOT_FOUND: passo 1 com o aviso, profissional apagado, lista buscada de novo', async () => {
      listProfessionals.mockResolvedValue({ professional_mode: 'ON', items: [carla, rodrigo] });
      hydrate({ professional: { kind: 'chosen', id: carla.id, name: 'Carla' } });
      await openStep3();
      const professionalCalls = listProfessionals.mock.calls.length;

      await confirmWith(userEvent.setup(), apiError(404, 'PROFESSIONAL_NOT_FOUND', 'Profissional não encontrado.'));

      expect(await title('Para quem é o agendamento?')).toHaveFocus();
      expect(fullPath()).toBe(BASE);
      expect(statusWith('O profissional escolhido não está mais disponível. Escolha outro.')).toBeDefined();
      expect(draft()?.professional).toBeNull();
      expect(draft()?.petId).toBe(PET_ID);
      await waitFor(() => expect(listProfessionals.mock.calls.length).toBeGreaterThan(professionalCalls));
    });

    it('5. 422 PET_SIZE_NOT_ACCEPTED: passo 1 com o aviso, Thor desabilitado pelo porte, servico e pets de novo, horarios nao', async () => {
      hydrate();
      await openStep3();
      const serviceCalls = listServices.mock.calls.length;
      const petsCalls = listPets.mock.calls.length;
      const availabilityCalls = getAvailability.mock.calls.length;

      await confirmWith(
        userEvent.setup(),
        apiError(422, 'PET_SIZE_NOT_ACCEPTED', 'Este serviço não atende pets de porte grande.', {
          details: [{ field: 'pet_id', message: 'Este serviço não atende pets de porte grande.' }],
        }),
      );

      expect(await title('Para quem é o agendamento?')).toHaveFocus();
      expect(statusWith('Este serviço não atende pets de porte grande.')).toBeDefined();
      expect(draft()?.petId).toBeNull();
      await waitFor(() => expect(listServices.mock.calls.length).toBeGreaterThan(serviceCalls));
      await waitFor(() => expect(listPets.mock.calls.length).toBeGreaterThan(petsCalls));
      const thor = await screen.findByRole('radio', { name: /^Thor/ });
      expect(thor).toBeDisabled();
      expect(thor).toHaveAccessibleDescription(expect.stringContaining('Este serviço não atende porte grande'));
      expect(getAvailability.mock.calls.length).toBe(availabilityCalls);
    });

    it('6a. 422 de customer_note: erro no campo (ligado), foco na observacao, fica no passo', async () => {
      hydrate({ note: 'x' });
      await openStep3();

      await confirmWith(
        userEvent.setup(),
        apiError(422, 'VALIDATION_ERROR', 'Alguns campos estão inválidos.', {
          details: [{ field: 'customer_note', message: 'A observação pode ter até 500 caracteres.' }],
        }),
      );

      await waitFor(() => expect(noteField()).toHaveFocus());
      expect(noteField()).toHaveAttribute('aria-invalid', 'true');
      expect(noteField()).toHaveAccessibleDescription(expect.stringContaining('A observação pode ter até 500 caracteres.'));
      expect(fullPath()).toBe(STEP3);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();

      // Editar o texto tira o erro do servidor do campo
      await userEvent.type(noteField(), 'y');
      expect(noteField()).not.toHaveAttribute('aria-invalid');
      expect(noteField()).not.toHaveAccessibleDescription(expect.stringContaining('A observação pode ter até 500 caracteres.'));
    });

    it('6b. 422 de outro campo: FormAlert com a mensagem + "Escolher outro horario", horarios de novo', async () => {
      hydrate();
      await openStep3();
      const availabilityCalls = getAvailability.mock.calls.length;

      await confirmWith(
        userEvent.setup(),
        apiError(422, 'VALIDATION_ERROR', 'Alguns campos estão inválidos.', {
          details: [{ field: 'starts_at', message: 'Agende com pelo menos 60 minutos de antecedência.' }],
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent('Agende com pelo menos 60 minutos de antecedência.');
      expect(screen.getByRole('button', { name: 'Escolher outro horário' })).toBeInTheDocument();
      expect(noteField()).not.toHaveAttribute('aria-invalid');
      await waitFor(() => expect(getAvailability.mock.calls.length).toBeGreaterThan(availabilityCalls));
    });

    it.each(['SERVICE_NOT_FOUND', 'STORE_NOT_FOUND'])(
      '7. 404 %s: "Servico nao encontrado." + "Voltar para a loja" que apaga o rascunho',
      async (code) => {
        hydrate();
        await openStep3();
        const user = userEvent.setup();

        await confirmWith(user, apiError(404, code, 'Não encontrado.'));

        expect(await screen.findByRole('alert')).toHaveTextContent('Serviço não encontrado.');
        await user.click(screen.getByRole('link', { name: 'Voltar para a loja' }));
        expect(await title('Loja')).toBeInTheDocument();
        expect(draft()).toBeNull();
      },
    );

    it('8. 404 PET_NOT_FOUND: "Pet nao encontrado." + "Escolher outro pet" → passo 1 com o aviso, pets de novo', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      await confirmWith(user, apiError(404, 'PET_NOT_FOUND', 'Pet não encontrado.'));
      expect(await screen.findByRole('alert')).toHaveTextContent('Pet não encontrado.');
      const petsCalls = listPets.mock.calls.length;
      await user.click(screen.getByRole('button', { name: 'Escolher outro pet' }));

      expect(await title('Para quem é o agendamento?')).toHaveFocus();
      expect(statusWith('O pet escolhido não foi encontrado. Escolha outro.')).toBeDefined();
      expect(draft()?.petId).toBeNull();
      await waitFor(() => expect(listPets.mock.calls.length).toBeGreaterThan(petsCalls));
    });

    it.each(['NETWORK_ERROR', 'TIMEOUT'])('9. %s: "Confira em Agenda" + "Ver agenda"; listas e horarios de novo', async (code) => {
      hydrate();
      const { client } = await openStep3();
      const invalidate = vi.spyOn(client, 'invalidateQueries');

      await confirmWith(userEvent.setup(), apiError(null, code, 'Sem conexão.'));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível confirmar agora. Confira em Agenda antes de tentar de novo.',
      );
      expect(screen.getByRole('link', { name: 'Ver agenda' })).toHaveAttribute('href', '/agenda');
      expect(invalidate).toHaveBeenCalledWith({ queryKey: appointmentsKeys.lists() });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: availabilityKeys.service(STORE_ID, SERVICE_ID) });
      expect(confirmButtons()[1]).toHaveFocus();
    });

    it('10. 429 com Retry-After: mensagem com a espera; Confirmar segue ativo e o novo envio limpa o erro', async () => {
      hydrate();
      await openStep3();
      const user = userEvent.setup();

      await confirmWith(user, apiError(429, 'TOO_MANY_REQUESTS', 'Muitas tentativas.', { retryAfterSeconds: 30 }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Tente novamente em 30 s.');
      expect(confirmButtons()[1]).not.toHaveAttribute('aria-disabled');
      createAppointment.mockImplementationOnce(() => new Promise(() => undefined));
      await user.click(confirmButtons()[1]);
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(createAppointment).toHaveBeenCalledTimes(2);
    });
  });
});
