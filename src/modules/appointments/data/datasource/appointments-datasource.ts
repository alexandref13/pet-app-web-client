import { httpClient } from '@/data/datasource/http-client';

import type { PetAppointmentPageDto, PetAppointmentsQueryDto } from '../dtos/pet-appointment-dto';

const MY_APPOINTMENTS_PATH = '/me/appointments';

// Agendamentos do cliente (Bearer). WC-005 lê só os próximos de um pet; WC-017 soma criar e detalhe
export const appointmentsDatasource = {
  async listPetUpcoming(petId: string, page: number, size: number): Promise<PetAppointmentPageDto> {
    const params: PetAppointmentsQueryDto = { scope: 'upcoming', pet_id: petId, page, size };
    const response = await httpClient.get<PetAppointmentPageDto>(MY_APPOINTMENTS_PATH, { params });
    return response.data;
  },
};
