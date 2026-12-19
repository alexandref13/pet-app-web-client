// Agendamento do pet que pode ocupar um horário (só o que o filtro de conflito precisa)
export type PetAppointment = {
  id: string;
  status: string;
  startsAt: string;
  endsAt: string;
  petId: string | null;
};
