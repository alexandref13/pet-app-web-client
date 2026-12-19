import { BOOKING_STEP_VALUES, type BookingStep } from '@/navigation/paths';

export type { BookingStep };

export const BOOKING_STEP_COUNT = 3;
export const BOOKING_STEP_LABELS: readonly string[] = ['Pet e profissional', 'Data e horário', 'Confirmar'];

// h1 de cada passo (A6)
export const BOOKING_STEP_TITLES: Readonly<Record<BookingStep, string>> = {
  1: 'Para quem é o agendamento?',
  2: 'Escolha o dia e o horário',
  3: 'Confira e confirme',
};

// `passo` da URL: ausente ou desconhecido = 1
export function parseBookingStep(value: string | null): BookingStep {
  if (value === BOOKING_STEP_VALUES[2]) return 2;
  if (value === BOOKING_STEP_VALUES[3]) return 3;
  return 1;
}

// Estado do push do Continuar: marca de onde veio (o "Voltar" do passo n vira history back se veio do n−1)
export type BookingFromState = { bookingFrom: BookingStep };

export function toBookingFromState(step: BookingStep): BookingFromState {
  return { bookingFrom: step };
}

export function readBookingFrom(state: unknown): BookingStep | null {
  if (typeof state !== 'object' || state === null) return null;
  const value = (state as Record<string, unknown>).bookingFrom;
  return value === 1 || value === 2 || value === 3 ? value : null;
}

export function previousStep(step: BookingStep): BookingStep | null {
  if (step === 3) return 2;
  if (step === 2) return 1;
  return null;
}

export function nextStep(step: BookingStep): BookingStep | null {
  if (step === 1) return 2;
  if (step === 2) return 3;
  return null;
}
