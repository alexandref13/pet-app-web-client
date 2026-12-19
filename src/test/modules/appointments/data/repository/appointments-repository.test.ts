import { appointmentsDatasource } from '@/modules/appointments/data/datasource/appointments-datasource';
import type { PetAppointmentDto } from '@/modules/appointments/data/dtos/pet-appointment-dto';
import {
  appointmentsRepository,
  PET_SCHEDULE_MAX_PAGES,
  toPetAppointment,
} from '@/modules/appointments/data/repository/appointments-repository';

vi.mock('@/modules/appointments/data/datasource/appointments-datasource');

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
