import {
  acceptedSizesHint,
  dateStepSubtitle,
  formatSlotSummary,
  petStepSubtitle,
  petSizeRejection,
  slotCountLabel,
  slotsAnnouncement,
  toDayChipView,
  toPetOptionView,
  toSlotGroups,
} from '@/modules/appointments/service/booking-formatters';
import type { BookingService } from '@/modules/appointments/data/models/booking-service';
import { otherPet, pet } from '@/test/support/pets';

const service: BookingService = {
  id: 'c4a10000-0000-4000-8000-000000000001',
  storeId: '5e110000-0000-4000-8000-000000000001',
  storeName: 'Loja Demo Pet App',
  type: 'BATH',
  name: 'Banho',
  priceCents: 5490,
  durationMinutes: 90,
  acceptedSizes: ['SMALL', 'MID'],
};

const slot = (localTime: string) => ({
  startsAt: `2026-12-05T${localTime}:00-03:00`,
  endsAt: `2026-12-05T${localTime}:00-03:00`,
  localTime,
});

describe('booking-formatters', () => {
  it('porte: motivo do bloqueio e dica so quando nem todos os portes sao atendidos', () => {
    expect(petSizeRejection('BIG')).toBe('Este serviço não atende porte grande');
    expect(acceptedSizesHint(['MID', 'SMALL'])).toBe('Este serviço atende porte pequeno e médio.');
    expect(acceptedSizesHint(['SMALL', 'MID', 'BIG'])).toBeNull();
    expect(acceptedSizesHint([])).toBeNull();
  });

  it('cartao do pet: porte nao aceito = desabilitado com o motivo; aceito sem motivo', () => {
    expect(toPetOptionView(pet, ['SMALL', 'MID'])).toMatchObject({
      name: 'Thor',
      subtitle: 'Golden Retriever · grande',
      initials: 'T',
      isDisabled: true,
      reason: 'Este serviço não atende porte grande',
    });
    expect(toPetOptionView(otherPet, ['SMALL', 'MID'])).toMatchObject({ isDisabled: false, reason: null });
    expect(toPetOptionView({ ...pet, breed: ' ' }, ['BIG']).subtitle).toBe('Grande');
  });

  it.each([
    [0, 'Sem horários'],
    [1, '1 horário'],
    [3, '3 horários'],
  ])('contagem %i → %s', (count, label) => {
    expect(slotCountLabel(count)).toBe(label);
  });

  it('chip de dia: dia da semana, "5/12", contagem e nome acessivel; sem horario = indisponivel', () => {
    expect(toDayChipView({ date: '2026-12-05', slots: [slot('09:00'), slot('10:30')] })).toEqual({
      value: '2026-12-05',
      weekdayLabel: 'Sáb',
      dayLabel: '5/12',
      countLabel: '2 horários',
      isAvailable: true,
      accessibleLabel: 'sábado, 5 de dezembro, 2 horários',
    });
    expect(toDayChipView({ date: '2026-12-06', slots: [] })).toMatchObject({ isAvailable: false, countLabel: 'Sem horários' });
  });

  it('periodos: Manha < 12:00, Tarde < 18:00, Noite; vazios saem', () => {
    const groups = toSlotGroups([slot('08:00'), slot('11:30'), slot('12:00'), slot('18:00')], '2026-12-05');

    expect(groups.map((group) => [group.label, group.slots.map((item) => item.label)])).toEqual([
      ['Manhã', ['08:00', '11:30']],
      ['Tarde', ['12:00']],
      ['Noite', ['18:00']],
    ]);
    expect(groups[0].slots[0].accessibleLabel).toBe('08:00, sábado, 5 de dezembro');
    expect(toSlotGroups([slot('14:00')], '2026-12-05').map((group) => group.label)).toEqual(['Tarde']);
  });

  it('resumo, anuncio e subtitulos', () => {
    expect(formatSlotSummary('2026-12-05', '10:30')).toBe('Sáb, 5 dez · 10:30');
    expect(slotsAnnouncement(3, '2026-12-05')).toBe('3 horários em 5 de dezembro');
    expect(petStepSubtitle(service)).toBe('Loja Demo Pet App · Banho');
    expect(dateStepSubtitle(service, 'Thor', { kind: 'chosen', id: 'x', name: 'Carla' })).toBe('Thor · Banho com Carla · 1 h 30 min');
    expect(dateStepSubtitle(service, 'Thor', { kind: 'any' })).toBe('Thor · Banho · 1 h 30 min');
  });
});
