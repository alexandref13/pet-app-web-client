import { toAppointment } from '@/data/repository/appointments-repository';
import { toNextAppointmentView } from '@/modules/home/service/next-appointment-view';
import { APPOINTMENT_ID, appointmentDto } from '@/test/support/appointments';

describe('toNextAppointmentView', () => {
  it('sem profissional: so a loja; data e hora de Sao Paulo; selo "Agendado"', () => {
    expect(toNextAppointmentView(toAppointment(appointmentDto()))).toEqual({
      id: APPOINTMENT_ID,
      statusLabel: 'Agendado',
      statusTone: 'success',
      title: 'Banho · Thor',
      storeLine: 'Loja Demo Pet App',
      dateLabel: 'Sáb, 5 dez',
      timeLabel: '10:30',
    });
  });

  it('com profissional: "<Loja> · com <Profissional>"', () => {
    const appointment = toAppointment(appointmentDto({ professional: { id: null, name: 'Carla' } }));

    expect(toNextAppointmentView(appointment).storeLine).toBe('Loja Demo Pet App · com Carla');
  });

  it('virada do dia em UTC: 02:30Z de domingo ainda e sabado 23:30 em Sao Paulo', () => {
    const appointment = toAppointment(
      appointmentDto({ starts_at: '2026-12-06T02:30:00Z', ends_at: '2026-12-06T03:15:00Z' }),
    );

    expect(toNextAppointmentView(appointment)).toMatchObject({ dateLabel: 'Sáb, 5 dez', timeLabel: '23:30' });
  });
});
