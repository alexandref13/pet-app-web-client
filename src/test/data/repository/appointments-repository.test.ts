import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import type { AppointmentDto, PetAppointmentDto } from '@/data/dtos/appointment-dto';
import {
  appointmentsRepository,
  PET_SCHEDULE_MAX_PAGES,
  toAppointment,
  toAppointmentPage,
  toCreateAppointmentRequestDto,
  toPetAppointment,
} from '@/data/repository/appointments-repository';

vi.mock('@/data/datasource/appointments-datasource');

const listPetUpcoming = vi.mocked(appointmentsDatasource.listPetUpcoming);
const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';

function item(index: number, patch: Partial<PetAppointmentDto> = {}): PetAppointmentDto {
  return {
    id: `a1b20000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    status: 'SCHEDULED',
    starts_at: '2026-12-05T13:00:00Z',
    ends_at: '2026-12-05T14:00:00Z',
    pet: { id: PET_ID },
    ...patch,
  };
}

function page(items: PetAppointmentDto[], pageIndex: number, totalPages: number) {
  return { items, page: pageIndex, size: 50, total_items: items.length, total_pages: totalPages };
}

describe('appointmentsRepository.listPetUpcoming', () => {
  it('segue total_pages ate o teto de 4 paginas, sem repetir o mesmo id', async () => {
    listPetUpcoming.mockImplementation(async (_pet, pageIndex) => page([item(pageIndex), item(0)], pageIndex, 9));

    const result = await appointmentsRepository.listPetUpcoming(PET_ID);

    expect(listPetUpcoming).toHaveBeenCalledTimes(PET_SCHEDULE_MAX_PAGES);
    expect(listPetUpcoming.mock.calls[0]).toEqual([PET_ID, 0, 50]);
    expect(result.map((appointment) => appointment.id)).toEqual([item(0).id, item(1).id, item(2).id, item(3).id]);
  });

  it('uma pagina so: uma requisicao', async () => {
    listPetUpcoming.mockResolvedValueOnce(page([item(1)], 0, 1));

    await expect(appointmentsRepository.listPetUpcoming(PET_ID)).resolves.toEqual([
      { id: item(1).id, status: 'SCHEDULED', startsAt: '2026-12-05T13:00:00Z', endsAt: '2026-12-05T14:00:00Z', petId: PET_ID },
    ]);
    expect(listPetUpcoming).toHaveBeenCalledTimes(1);
  });

  it('itens ilegiveis saem sem derrubar a lista; pet nulo vira petId null', async () => {
    listPetUpcoming.mockResolvedValueOnce(
      page([item(1, { starts_at: 'ontem' }), item(2, { pet: null }), null as unknown as PetAppointmentDto], 0, 1),
    );

    const result = await appointmentsRepository.listPetUpcoming(PET_ID);

    expect(result).toEqual([expect.objectContaining({ id: item(2).id, petId: null })]);
    expect(toPetAppointment({ status: 'SCHEDULED' })).toBeNull();
  });

  it('pagina sem lista → INVALID_RESPONSE', async () => {
    listPetUpcoming.mockResolvedValueOnce({ page: 0 } as never);

    await expect(appointmentsRepository.listPetUpcoming(PET_ID)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});

const APPOINTMENT_ID = '1a2b3c4d-0000-4000-8000-000000000001';
const SERVICE_ID = 'c5e70000-0000-4000-8000-000000000001';
const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const PROFESSIONAL_ID = '9f0f0000-0000-4000-8000-000000000001';
const STARTS_AT = '2026-12-05T13:30:00Z';

// Objeto do contrato (appointments.md#appointment-object)
const appointmentDto: AppointmentDto = {
  id: APPOINTMENT_ID,
  status: 'SCHEDULED',
  cancelled_by: null,
  starts_at: STARTS_AT,
  ends_at: '2026-12-05T14:15:00Z',
  store: { id: STORE_ID, name: 'Loja Demo Pet App' },
  service: {
    id: SERVICE_ID,
    type: 'BATH',
    name: 'Banho',
    price_cents: 5490,
    currency: 'BRL',
    duration_minutes: 45,
    image_url: null,
  },
  pet: { id: PET_ID, name: 'Thor', size: 'BIG' },
  professional: { id: PROFESSIONAL_ID, name: 'Carla' },
  customer_note: 'Cuidado com as orelhas.',
  created_at: '2026-12-01T12:00:00.204551Z',
};

describe('toCreateAppointmentRequestDto', () => {
  const base = { serviceId: SERVICE_ID, petId: PET_ID, startsAt: STARTS_AT, professionalId: null, customerNote: null };

  it('sem profissional e sem observacao: so as chaves obrigatorias (nem null)', () => {
    expect(toCreateAppointmentRequestDto(base)).toStrictEqual({ service_id: SERVICE_ID, pet_id: PET_ID, starts_at: STARTS_AT });
  });

  it('professional_id so com profissional escolhido; customer_note so com texto', () => {
    expect(
      toCreateAppointmentRequestDto({ ...base, professionalId: PROFESSIONAL_ID, customerNote: 'Pelo embolado.' }),
    ).toStrictEqual({
      service_id: SERVICE_ID,
      pet_id: PET_ID,
      starts_at: STARTS_AT,
      professional_id: PROFESSIONAL_ID,
      customer_note: 'Pelo embolado.',
    });
  });
});

describe('toAppointment', () => {
  it('mapeia o objeto do contrato', () => {
    expect(toAppointment(appointmentDto)).toEqual({
      id: APPOINTMENT_ID,
      status: 'SCHEDULED',
      cancelledBy: null,
      startsAt: STARTS_AT,
      endsAt: '2026-12-05T14:15:00Z',
      store: { id: STORE_ID, name: 'Loja Demo Pet App' },
      service: { id: SERVICE_ID, name: 'Banho', priceCents: 5490, durationMinutes: 45, imageUrl: null },
      pet: { id: PET_ID, name: 'Thor' },
      professional: { id: PROFESSIONAL_ID, name: 'Carla' },
      customerNote: 'Cuidado com as orelhas.',
    });
  });

  it('status desconhecido vira UNKNOWN; cancelado pela loja; pet e profissional excluidos (id null)', () => {
    expect(toAppointment({ ...appointmentDto, status: 'NO_SHOW' }).status).toBe('UNKNOWN');
    expect(toAppointment({ ...appointmentDto, status: 'CANCELLED', cancelled_by: 'STORE' })).toEqual({
      ...toAppointment(appointmentDto),
      status: 'CANCELLED',
      cancelledBy: 'STORE',
    });
    const deleted = toAppointment({ ...appointmentDto, pet: { id: null, name: 'Thor', size: 'BIG' }, professional: { id: null, name: 'Carla' } });
    expect(deleted.pet).toEqual({ id: null, name: 'Thor' });
    expect(deleted.professional).toEqual({ id: null, name: 'Carla' });
  });

  it('campos so de exibicao fora do formato viram null, sem derrubar', () => {
    const result = toAppointment({ ...appointmentDto, professional: { id: 1 } as never, customer_note: '   ' });

    expect(result).toEqual({ ...toAppointment(appointmentDto), professional: null, customerNote: null });
  });

  it.each([
    ['corpo nulo', null],
    ['corpo texto', 'ok'],
    ['sem loja', { ...appointmentDto, store: null }],
    ['sem servico', { ...appointmentDto, service: undefined }],
    ['sem id', { ...appointmentDto, id: '' }],
    ['moeda outra', { ...appointmentDto, service: { ...appointmentDto.service, currency: 'USD' } }],
    ['preco zero', { ...appointmentDto, service: { ...appointmentDto.service, price_cents: 0 } }],
    ['preco texto', { ...appointmentDto, service: { ...appointmentDto.service, price_cents: '5490' } }],
    ['duracao acima de 24 h', { ...appointmentDto, service: { ...appointmentDto.service, duration_minutes: 1441 } }],
    ['inicio ilegivel', { ...appointmentDto, starts_at: 'amanha' }],
    ['pet sem nome', { ...appointmentDto, pet: { id: PET_ID, name: '', size: 'BIG' } }],
  ])('%s → INVALID_RESPONSE', (_label, value) => {
    expect(() => toAppointment(value)).toThrow(expect.objectContaining({ code: 'INVALID_RESPONSE' }));
  });
});

describe('appointmentsRepository.create/get', () => {
  it('create manda o corpo do mapper e devolve o agendamento', async () => {
    vi.mocked(appointmentsDatasource.create).mockResolvedValueOnce(appointmentDto);

    const result = await appointmentsRepository.create({
      serviceId: SERVICE_ID,
      petId: PET_ID,
      startsAt: STARTS_AT,
      professionalId: null,
      customerNote: 'Pelo embolado.',
    });

    expect(appointmentsDatasource.create).toHaveBeenCalledWith({
      service_id: SERVICE_ID,
      pet_id: PET_ID,
      starts_at: STARTS_AT,
      customer_note: 'Pelo embolado.',
    });
    expect(result.id).toBe(APPOINTMENT_ID);
  });

  it('get com resposta fora do contrato → INVALID_RESPONSE', async () => {
    vi.mocked(appointmentsDatasource.get).mockResolvedValueOnce(null as never);

    await expect(appointmentsRepository.get(APPOINTMENT_ID)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
    expect(appointmentsDatasource.get).toHaveBeenCalledWith(APPOINTMENT_ID);
  });
});

describe('toAppointmentPage / list / cancel (WC-007)', () => {
  const pageDto = (patch: Record<string, unknown> = {}) => ({
    items: [appointmentDto],
    page: 0,
    size: 20,
    total_items: 1,
    total_pages: 1,
    ...patch,
  });

  it('mapeia a pagina: itens pelo toAppointment, contadores em camelCase', () => {
    expect(toAppointmentPage(pageDto({ page: 1, total_items: 21, total_pages: 2 }))).toEqual({
      items: [toAppointment(appointmentDto)],
      page: 1,
      totalItems: 21,
      totalPages: 2,
    });
  });

  it.each([
    ['corpo null', null],
    ['corpo lista', []],
    ['sem items', pageDto({ items: undefined })],
    ['page negativo', pageDto({ page: -1 })],
    ['total_items texto', pageDto({ total_items: '1' })],
    ['total_pages decimal', pageDto({ total_pages: 1.5 })],
    ['item fora do contrato', pageDto({ items: [appointmentDto, { id: 'x' }] })],
  ])('%s → INVALID_RESPONSE', (_label, value) => {
    expect(() => toAppointmentPage(value)).toThrow(expect.objectContaining({ code: 'INVALID_RESPONSE' }));
  });

  it('list repassa scope/page/size e mapeia; resposta ruim falha fechado', async () => {
    vi.mocked(appointmentsDatasource.list).mockResolvedValueOnce(pageDto() as never).mockResolvedValueOnce({} as never);

    const result = await appointmentsRepository.list({ scope: 'upcoming', page: 0, size: 20 });

    expect(appointmentsDatasource.list).toHaveBeenCalledWith({ scope: 'upcoming', page: 0, size: 20 });
    expect(result.items.map((item) => item.id)).toEqual([APPOINTMENT_ID]);
    await expect(appointmentsRepository.list({ scope: 'past', page: 0, size: 20 })).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('cancel devolve o agendamento cancelado; corpo fora do contrato → INVALID_RESPONSE', async () => {
    vi.mocked(appointmentsDatasource.cancel)
      .mockResolvedValueOnce({ ...appointmentDto, status: 'CANCELLED', cancelled_by: 'CUSTOMER' })
      .mockResolvedValueOnce('ok' as never);

    const result = await appointmentsRepository.cancel(APPOINTMENT_ID);

    expect(appointmentsDatasource.cancel).toHaveBeenCalledWith(APPOINTMENT_ID);
    expect(result).toMatchObject({ status: 'CANCELLED', cancelledBy: 'CUSTOMER' });
    await expect(appointmentsRepository.cancel(APPOINTMENT_ID)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });
});
