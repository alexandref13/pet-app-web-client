import type { AppointmentScope } from '@/data/models/appointment';

// Única fonte dos caminhos de rota: nunca escrever URL literal fora daqui.
// Mapa completo previsto no design (design/web-client-v1/README.md); cada rota entra com a task do seu módulo.
export const paths = {
  home: '/',
  login: '/entrar',
  register: '/criar-conta',
  verifyEmail: '/confirmar-email',
  forgotPassword: '/esqueci-senha',
  resetCode: '/esqueci-senha/codigo',
  newPassword: '/esqueci-senha/nova-senha',
  explore: '/explorar',
  // Perfil da loja (WC-004) e o agendamento de um serviço dela (?servico=<id>&passo=…, WC-005)
  storeProfile: '/lojas/:storeId',
  booking: '/lojas/:storeId/agendar',
  agenda: '/agenda',
  // Um agendamento (WC-007) e a página de agendamento confirmado (WC-017)
  appointmentDetail: '/agenda/:appointmentId',
  bookingConfirmed: '/agenda/:appointmentId/confirmado',
  pets: '/pets',
  petNew: '/pets/novo',
  petDetail: '/pets/:petId',
  petEdit: '/pets/:petId/editar',
  account: '/conta',
  accountProfile: '/conta/perfil',
  accountPassword: '/conta/senha',
  accountEmail: '/conta/email',
  accountEmailCode: '/conta/email/codigo',
  accountAddresses: '/conta/enderecos',
  accountAddressNew: '/conta/enderecos/novo',
  accountAddressEdit: '/conta/enderecos/:addressId',
} as const;

export type AppPath = (typeof paths)[keyof typeof paths];

// Caminhos com id (o id vai codificado: nunca vira outro segmento da URL)
export function buildPetPath(petId: string): string {
  return `/pets/${encodeURIComponent(petId)}`;
}

export function buildPetEditPath(petId: string): string {
  return `${buildPetPath(petId)}/editar`;
}

export function storeProfilePath(storeId: string): string {
  return `/lojas/${encodeURIComponent(storeId)}`;
}

// Agendar um serviço da loja: só o id do serviço vai na busca (a página remonta o serviço a partir da loja)
export const BOOKING_SERVICE_PARAM = 'servico';

export function bookingPath(storeId: string, serviceId: string): string {
  const search = new URLSearchParams({ [BOOKING_SERVICE_PARAM]: serviceId });
  return `${storeProfilePath(storeId)}/agendar?${search.toString()}`;
}

// Passo do agendamento na busca (WC-005): ausente = 1 (pet e profissional), "horario" = 2, "confirmar" = 3
export const BOOKING_STEP_PARAM = 'passo';
export type BookingStep = 1 | 2 | 3;
export const BOOKING_STEP_VALUES: Readonly<Record<Exclude<BookingStep, 1>, string>> = { 2: 'horario', 3: 'confirmar' };

// Única forma de montar a URL de um passo (o passo 1 não leva `passo`)
export function bookingStepPath(storeId: string, serviceId: string, step: BookingStep): string {
  const search = new URLSearchParams({ [BOOKING_SERVICE_PARAM]: serviceId });
  if (step !== 1) search.set(BOOKING_STEP_PARAM, BOOKING_STEP_VALUES[step]);
  return `${storeProfilePath(storeId)}/agendar?${search.toString()}`;
}

// Aba da Agenda na busca (WC-007): Próximos = /agenda sem busca; Anteriores = ?aba=anteriores
export const AGENDA_TAB_PARAM = 'aba';
export const AGENDA_PAST_TAB_VALUE = 'anteriores';

export function agendaSearch(tab: AppointmentScope): string {
  return tab === 'past' ? `?${AGENDA_TAB_PARAM}=${AGENDA_PAST_TAB_VALUE}` : '';
}

export function agendaPath(tab: AppointmentScope = 'upcoming'): string {
  return `${paths.agenda}${agendaSearch(tab)}`;
}

export function appointmentDetailPath(appointmentId: string): string {
  return `/agenda/${encodeURIComponent(appointmentId)}`;
}

export function bookingConfirmedPath(appointmentId: string): string {
  return `${appointmentDetailPath(appointmentId)}/confirmado`;
}

export function buildAccountAddressEditPath(addressId: string): string {
  return `/conta/enderecos/${encodeURIComponent(addressId)}`;
}
