import type { ServiceProfessionals } from '@/modules/appointments/data/models/professional';
import {
  NO_PREFERENCE_VALUE,
  professionalIdOf,
  professionalOptionValue,
  professionalSummaryValue,
  toProfessionalOptions,
} from '@/modules/appointments/service/booking-professional';
import { resolveProfessionalStep } from '@/modules/appointments/service/professional-step';

const carla = { id: '9f0f0000-0000-4000-8000-000000000001', name: 'Carla', imageUrl: null };
const rodrigo = { id: '9f0f0000-0000-4000-8000-000000000002', name: 'Rodrigo Alves', imageUrl: null };
const on = (items: ServiceProfessionals['items']): ServiceProfessionals => ({ mode: 'ON', items });

describe('resolveProfessionalStep', () => {
  it.each<[string, ServiceProfessionals | null, ReturnType<typeof resolveProfessionalStep>]>([
    ['falha (sem dados) → pula sem escolha', null, { kind: 'skip', professional: { kind: 'none' } }],
    ['OFF → pula sem escolha', { mode: 'OFF', items: [] }, { kind: 'skip', professional: { kind: 'none' } }],
    ['ON com 1 → escolhido sozinho', on([carla]), { kind: 'skip', professional: { kind: 'chosen', id: carla.id, name: 'Carla' } }],
    ['ON com 0 → escolher (estado vazio)', on([]), { kind: 'choose' }],
    ['ON com 2 → escolher', on([carla, rodrigo]), { kind: 'choose' }],
  ])('%s', (_label, input, expected) => {
    expect(resolveProfessionalStep(input)).toEqual(expected);
  });
});

describe('booking-professional', () => {
  it('"Sem preferencia" primeiro so com 2+, depois a ordem do servidor', () => {
    expect(toProfessionalOptions(on([rodrigo, carla])).map((option) => option.label)).toEqual([
      'Sem preferência',
      'Rodrigo Alves',
      'Carla',
    ]);
    expect(toProfessionalOptions(on([carla])).map((option) => option.label)).toEqual(['Carla']);
    expect(toProfessionalOptions({ mode: 'OFF', items: [carla] })).toEqual([]);
  });

  it('valor do radio, id enviado e linha do resumo por escolha', () => {
    const chosen = { kind: 'chosen', id: carla.id, name: 'Carla' } as const;

    expect([professionalOptionValue(chosen), professionalOptionValue({ kind: 'any' }), professionalOptionValue(null)]).toEqual([
      carla.id,
      NO_PREFERENCE_VALUE,
      '',
    ]);
    expect([professionalIdOf(chosen), professionalIdOf({ kind: 'any' }), professionalIdOf({ kind: 'none' })]).toEqual([
      carla.id,
      null,
      null,
    ]);
    expect([
      professionalSummaryValue(chosen),
      professionalSummaryValue({ kind: 'any' }),
      professionalSummaryValue({ kind: 'none' }),
    ]).toEqual(['Carla', 'Sem preferência', null]);
  });
});
