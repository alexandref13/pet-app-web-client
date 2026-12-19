import { bookingStepPath } from '@/navigation/paths';
import {
  nextStep,
  parseBookingStep,
  previousStep,
  readBookingFrom,
  toBookingFromState,
} from '@/modules/appointments/service/booking-steps';

const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const SERVICE_ID = 'c4a10000-0000-4000-8000-000000000001';

describe('booking-steps', () => {
  it.each([
    [null, 1],
    ['', 1],
    ['outro', 1],
    ['HORARIO', 1],
    ['horario', 2],
    ['confirmar', 3],
  ])('passo=%s → %i', (value, expected) => {
    expect(parseBookingStep(value)).toBe(expected);
  });

  it('bookingStepPath monta a URL de cada passo (o passo 1 sem `passo`) e volta pelo parse', () => {
    expect(bookingStepPath(STORE_ID, SERVICE_ID, 1)).toBe(`/lojas/${STORE_ID}/agendar?servico=${SERVICE_ID}`);
    expect(bookingStepPath(STORE_ID, SERVICE_ID, 2)).toBe(`/lojas/${STORE_ID}/agendar?servico=${SERVICE_ID}&passo=horario`);
    for (const step of [1, 2, 3] as const) {
      const search = new URL(bookingStepPath(STORE_ID, SERVICE_ID, step), 'http://x').searchParams;
      expect(parseBookingStep(search.get('passo'))).toBe(step);
    }
  });

  it('ids com caracteres especiais vao codificados', () => {
    expect(bookingStepPath('a/b', 'c&d', 3)).toBe('/lojas/a%2Fb/agendar?servico=c%26d&passo=confirmar');
  });

  it('bookingFrom: so 1, 2 ou 3 sobrevive do historico', () => {
    expect(readBookingFrom(JSON.parse(JSON.stringify(toBookingFromState(2))))).toBe(2);
    expect([readBookingFrom(null), readBookingFrom({ bookingFrom: '1' }), readBookingFrom({ bookingFrom: 4 })]).toEqual([
      null,
      null,
      null,
    ]);
  });

  it('passo anterior e seguinte', () => {
    expect([previousStep(1), previousStep(2), previousStep(3)]).toEqual([null, 1, 2]);
    expect([nextStep(1), nextStep(2), nextStep(3)]).toEqual([2, 3, null]);
  });
});
