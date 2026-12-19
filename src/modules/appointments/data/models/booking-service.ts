import type { PetSize } from '@/data/models/pet-size';

// Serviço sendo agendado, com a loja (o nome vem de service.store.name)
export type BookingService = {
  id: string;
  storeId: string;
  storeName: string;
  // Código do backend (BATH, GROOMING…); só exibição
  type: string;
  name: string;
  priceCents: number;
  durationMinutes: number;
  // Só os portes conhecidos, de pequeno a grande (ausente/null no contrato = todos)
  acceptedSizes: PetSize[];
};

export type BookingServicePage = {
  items: BookingService[];
  totalPages: number;
};
