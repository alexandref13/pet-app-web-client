import type { BookingSlot } from '@/store/use-booking-draft-store';

// starts_at/ends_at exatamente como vieram (ISO UTC); localTime "HH:mm" de São Paulo
export type Slot = BookingSlot;

export type AvailabilityDay = {
  date: string;
  slots: Slot[];
};

export type Availability = {
  days: AvailabilityDay[];
};

// professionalId: só vai na requisição com um profissional escolhido (null = sem o parâmetro)
export type AvailabilityParams = {
  storeId: string;
  serviceId: string;
  professionalId: string | null;
  from: string;
  to: string;
};
