// Agenda do pet (../backend/docs/api/appointments.md#get-meappointments, API-019): só o que esconde horários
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
