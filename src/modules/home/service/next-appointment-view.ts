import type { Appointment } from '@/data/models/appointment';
import type { StatusTone } from '@/shared/components/StatusBadge/StatusBadge';
import {
  appointmentShortDateLabel,
  appointmentTimeLabel,
  statusLabel,
  statusTone,
} from '@/shared/utils/appointment-labels';

export type NextAppointmentView = {
  id: string;
  statusLabel: string;
  statusTone: StatusTone;
  // "<Serviço> · <Pet>"
  title: string;
  // "<Loja>" ou "<Loja> · com <Profissional>"
  storeLine: string;
  // "Sáb, 5 dez" e "10:30" (São Paulo)
  dateLabel: string;
  timeLabel: string;
};

// Cartão "Próximo agendamento" do Início (design v1 · 02 .card.hl)
export function toNextAppointmentView(appointment: Appointment): NextAppointmentView {
  const withProfessional = appointment.professional ? ` · com ${appointment.professional.name}` : '';
  return {
    id: appointment.id,
    statusLabel: statusLabel(appointment),
    statusTone: statusTone(appointment),
    title: `${appointment.service.name} · ${appointment.pet.name}`,
    storeLine: `${appointment.store.name}${withProfessional}`,
    dateLabel: appointmentShortDateLabel(appointment.startsAt),
    timeLabel: appointmentTimeLabel(appointment.startsAt),
  };
}
