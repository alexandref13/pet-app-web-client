// UNKNOWN: status novo do backend (a tela não quebra por causa dele)
export type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'UNKNOWN';
export type AppointmentCanceller = 'CUSTOMER' | 'STORE';
export type AppointmentScope = 'upcoming' | 'past';

// Agendamento do cliente (WC-017; lido também pela Agenda, WC-007, e pelo Início, WC-012)
export type Appointment = {
  id: string;
  status: AppointmentStatus;
  cancelledBy: AppointmentCanceller | null;
  // Instantes ISO como vieram da API (exibir em São Paulo)
  startsAt: string;
  endsAt: string;
  store: { id: string; name: string };
  // Retrato do serviço na hora do agendamento (service.type não é mapeado: não é exibido)
  service: { id: string; name: string; priceCents: number; durationMinutes: number; imageUrl: string | null };
  // Retrato do pet (pet.size não é mapeado); id é null depois que o pet é excluído
  pet: { id: string | null; name: string };
  // null = agendado sem a escolha de profissional; id é null depois que ele é excluído
  professional: { id: string | null; name: string } | null;
  // Observação do tutor para a loja; null = sem observação
  customerNote: string | null;
};

// Uma página de GET /me/appointments (Agenda, WC-007): page 0-based, como na API
export type AppointmentPage = {
  items: Appointment[];
  page: number;
  totalItems: number;
  totalPages: number;
};

export type AppointmentListParams = { scope: AppointmentScope; page: number; size: number };

// professionalId null = sem o campo ("Sem preferência" ou loja sem a escolha)
export type CreateAppointmentInput = {
  serviceId: string;
  petId: string;
  startsAt: string;
  professionalId: string | null;
  // Já aparada; null = em branco (a chave não é enviada)
  customerNote: string | null;
};
