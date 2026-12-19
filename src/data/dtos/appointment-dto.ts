// Agendamento do cliente (../backend/docs/api/appointments.md#appointment-object). O tipo é o contrato; o mapper
// (toAppointment) confere a resposta real e falha fechado
export type AppointmentStoreDto = { id: string; name: string };

export type AppointmentServiceDto = {
  id: string;
  type: string;
  name: string;
  price_cents: number;
  currency: string;
  duration_minutes: number;
  image_url: string | null;
};

export type AppointmentPetDto = { id: string | null; name: string; size: string };

export type AppointmentProfessionalDto = { id: string | null; name: string };

export type AppointmentDto = {
  id: string;
  status: string;
  cancelled_by: string | null;
  starts_at: string;
  ends_at: string;
  store: AppointmentStoreDto;
  service: AppointmentServiceDto;
  pet: AppointmentPetDto;
  professional: AppointmentProfessionalDto | null;
  customer_note: string | null;
  created_at: string;
};

// GET /me/appointments?scope=&page=&size= (Agenda, WC-007): página do contrato; o repository confere a forma
export type AppointmentPageDto = {
  items: AppointmentDto[];
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
};

export type AppointmentsQueryDto = {
  scope: 'upcoming' | 'past';
  page: number;
  size: number;
};

// POST /me/appointments: professional_id só com profissional escolhido; customer_note só com texto (já aparado)
export type CreateAppointmentRequestDto = {
  service_id: string;
  pet_id: string;
  starts_at: string;
  professional_id?: string;
  customer_note?: string;
};

// Agenda do pet (GET /me/appointments?scope=upcoming&pet_id=, API-019): só o que esconde horários
export type PetAppointmentDto = {
  id: string;
  status: string;
  starts_at: string;
  ends_at: string;
  pet: { id: string | null } | null;
};

export type PetAppointmentPageDto = {
  items: PetAppointmentDto[];
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
};

export type PetAppointmentsQueryDto = {
  scope: 'upcoming';
  pet_id: string;
  page: number;
  size: number;
};
