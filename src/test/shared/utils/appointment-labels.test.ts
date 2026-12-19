import {
  appointmentShortDateLabel,
  appointmentTimeLabel,
  statusLabel,
  statusTone,
  toAppointmentDateTime,
} from '@/shared/utils/appointment-labels';

describe('appointment-labels', () => {
  it.each([
    ['SCHEDULED', null, 'Agendado', 'success'],
    ['COMPLETED', null, 'Concluído', 'success'],
    ['CANCELLED', 'CUSTOMER', 'Cancelado pelo cliente', 'danger'],
    ['CANCELLED', 'STORE', 'Cancelado pela loja', 'danger'],
    ['CANCELLED', null, 'Cancelado', 'danger'],
    ['UNKNOWN', null, 'Status indisponível', 'neutral'],
  ] as const)('%s/%s → %s (%s)', (status, cancelledBy, label, tone) => {
    expect(statusLabel({ status, cancelledBy })).toBe(label);
    expect(statusTone({ status })).toBe(tone);
  });

  it('data curta e hora em Sao Paulo (nunca no fuso do navegador)', () => {
    // 02:30 UTC de domingo = 23:30 de sábado em São Paulo
    expect(appointmentShortDateLabel('2026-12-06T02:30:00Z')).toBe('Sáb, 5 dez');
    expect(appointmentTimeLabel('2026-12-06T02:30:00Z')).toBe('23:30');
    expect(appointmentShortDateLabel('2026-12-05T13:30:00Z')).toBe('Sáb, 5 dez');
    expect(appointmentTimeLabel('2026-12-05T13:30:00Z')).toBe('10:30');
  });

  it('instante ilegivel nao quebra: volta como veio', () => {
    expect(toAppointmentDateTime('x')).toEqual({ date: 'x', time: 'x' });
  });
});
