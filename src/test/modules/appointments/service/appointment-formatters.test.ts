import type { Appointment } from '@/data/models/appointment';
import type { BookingService } from '@/modules/appointments/data/models/booking-service';
import {
  petScheduleConflictMessage,
  petSummaryValue,
  statusLabel,
  statusTone,
  toConfirmedAppointmentView,
  toConfirmSummaryView,
} from '@/modules/appointments/service/appointment-formatters';
import { formatCents } from '@/shared/utils/money';
import { formatDuration } from '@/shared/utils/duration';

const conflict = {
  appointmentId: '1a2b3c4d-0000-4000-8000-000000000001',
  storeName: 'Pet Shop Amigo Fiel',
  startsAt: '2026-12-05T13:00:00Z',
  endsAt: '2026-12-05T14:00:00Z',
};

const service: BookingService = {
  id: 'c4a10000-0000-4000-8000-000000000001',
  storeId: '5e110000-0000-4000-8000-000000000001',
  storeName: 'Loja Demo Pet App',
  type: 'BATH',
  name: 'Banho',
  priceCents: 5490,
  durationMinutes: 45,
  acceptedSizes: ['SMALL', 'MID', 'BIG'],
};

const appointment: Appointment = {
  id: '1a2b3c4d-0000-4000-8000-000000000009',
  status: 'SCHEDULED',
  cancelledBy: null,
  // 10:30 em São Paulo
  startsAt: '2026-12-05T13:30:00Z',
  endsAt: '2026-12-05T14:15:00Z',
  store: { id: service.storeId, name: 'Loja Demo Pet App' },
  service: { id: service.id, name: 'Banho', priceCents: 5490, durationMinutes: 45, imageUrl: null },
  pet: { id: null, name: 'Thor' },
  professional: { id: null, name: 'Carla' },
  customerNote: null,
};

describe('petScheduleConflictMessage', () => {
  it('mesmo dia: so o intervalo e a loja (horario de Sao Paulo)', () => {
    expect(petScheduleConflictMessage('Thor', conflict, '2026-12-05')).toBe(
      'Thor já tem um agendamento das 10:00 às 11:00 na loja Pet Shop Amigo Fiel. Escolha outro horário.',
    );
  });

  it('outro dia: com a data', () => {
    expect(petScheduleConflictMessage('Thor', conflict, '2026-12-04')).toBe(
      'Thor já tem um agendamento em 5/12, das 10:00 às 11:00, na loja Pet Shop Amigo Fiel. Escolha outro horário.',
    );
  });

  it('conflito ilegivel: texto generico', () => {
    expect(petScheduleConflictMessage('Thor', null, '2026-12-05')).toBe(
      'Thor já tem um agendamento nesse horário. Escolha outro horário.',
    );
  });
});

describe('status', () => {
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
});

describe('resumo do passo 3', () => {
  const slot = { startsAt: '2026-12-05T13:30:00Z', endsAt: '2026-12-05T14:15:00Z', localTime: '10:30' };
  const pet = { name: 'Thor', breed: 'Golden Retriever', size: 'BIG' as const };

  it('quando com o fim do ends_at; pet com raca e porte; profissional escolhido', () => {
    expect(
      toConfirmSummaryView({ service, pet, date: '2026-12-05', slot, professional: { kind: 'chosen', id: 'x', name: 'Carla' } }),
    ).toEqual({
      serviceName: 'Banho',
      serviceDetail: `Loja Demo Pet App · ${formatDuration(45)}`,
      whenValue: 'Sábado, 5 de dezembro · 10:30 às 11:15',
      petValue: 'Thor · Golden Retriever, grande',
      professionalValue: 'Carla',
      priceLabel: formatCents(5490),
    });
  });

  it('"Sem preferencia" para any; sem linha para none; sem raca so o porte', () => {
    const base = { service, pet, date: '2026-12-05', slot };
    expect(toConfirmSummaryView({ ...base, professional: { kind: 'any' } }).professionalValue).toBe('Sem preferência');
    expect(toConfirmSummaryView({ ...base, professional: { kind: 'none' } }).professionalValue).toBeNull();
    expect(petSummaryValue({ name: 'Mel', breed: '  ', size: 'SMALL' })).toBe('Mel · pequeno');
  });
});

describe('toConfirmedAppointmentView', () => {
  it('cartao do confirmado: servico · pet, loja · com profissional, selo, data curta, hora e valor', () => {
    expect(toConfirmedAppointmentView(appointment)).toEqual({
      title: 'Banho · Thor',
      subtitle: 'Loja Demo Pet App · com Carla',
      statusLabel: 'Agendado',
      statusTone: 'success',
      dateLabel: 'Sáb, 5 dez',
      timeLabel: '10:30',
      priceLabel: formatCents(5490),
    });
  });

  it('sem profissional: sem o "com"; data pelo dia de Sao Paulo (01:30Z = 22:30 da vespera)', () => {
    const view = toConfirmedAppointmentView({ ...appointment, professional: null, startsAt: '2026-12-06T01:30:00Z' });

    expect(view.subtitle).toBe('Loja Demo Pet App');
    expect(view.dateLabel).toBe('Sáb, 5 dez');
    expect(view.timeLabel).toBe('22:30');
  });
});
