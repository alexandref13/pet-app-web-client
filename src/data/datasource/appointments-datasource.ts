import { httpClient } from '@/data/datasource/http-client';
import type {
  AppointmentDto,
  AppointmentPageDto,
  AppointmentsQueryDto,
  CreateAppointmentRequestDto,
  PetAppointmentPageDto,
  PetAppointmentsQueryDto,
} from '@/data/dtos/appointment-dto';

const MY_APPOINTMENTS_PATH = '/me/appointments';

// Agendamentos do cliente (Bearer, ../backend/docs/api/appointments.md). Os corpos voltam como unknown na prática:
// o repository confere
export const appointmentsDatasource = {
  async list(params: AppointmentsQueryDto): Promise<AppointmentPageDto> {
    const response = await httpClient.get<AppointmentPageDto>(MY_APPOINTMENTS_PATH, { params });
    return response.data;
  },

  async listPetUpcoming(petId: string, page: number, size: number): Promise<PetAppointmentPageDto> {
    const params: PetAppointmentsQueryDto = { scope: 'upcoming', pet_id: petId, page, size };
    const response = await httpClient.get<PetAppointmentPageDto>(MY_APPOINTMENTS_PATH, { params });
    return response.data;
  },

  async create(body: CreateAppointmentRequestDto): Promise<AppointmentDto> {
    const response = await httpClient.post<AppointmentDto>(MY_APPOINTMENTS_PATH, body);
    return response.data;
  },

  async get(id: string): Promise<AppointmentDto> {
    const response = await httpClient.get<AppointmentDto>(`${MY_APPOINTMENTS_PATH}/${encodeURIComponent(id)}`);
    return response.data;
  },

  // Sem corpo (appointments.md: POST /me/appointments/{id}/cancel)
  async cancel(id: string): Promise<AppointmentDto> {
    const response = await httpClient.post<AppointmentDto>(`${MY_APPOINTMENTS_PATH}/${encodeURIComponent(id)}/cancel`);
    return response.data;
  },
};
