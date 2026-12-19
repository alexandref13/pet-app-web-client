import { formatDuration } from '@/shared/utils/duration';
import { formatCents } from '@/shared/utils/money';
import { acceptedSizesLabel } from '@/shared/utils/pet-sizes';

import type { StoreService } from '../data/models/store';

export const SERVICES_TITLE = 'Serviços';
export const LOADING_SERVICES_LABEL = 'Carregando serviços';
export const EMPTY_SERVICES_TITLE = 'Nenhum serviço disponível';
export const EMPTY_SERVICES_DESCRIPTION = 'Esta loja não tem serviços no momento.';
export const LOAD_MORE_SERVICES_LABEL = 'Mostrar mais serviços';
export const RETRY_LABEL = 'Tentar novamente';
export const BOOK_LABEL = 'Agendar';
export const OTHER_TYPE_LABEL = 'Outro';

// Rótulos dos códigos de ../backend/docs/api/services.md#service-types; a lista pode crescer
const SERVICE_TYPE_LABELS: ReadonlyMap<string, string> = new Map([
  ['BATH', 'Banho'],
  ['GROOMING', 'Tosa'],
  ['BATH_AND_GROOMING', 'Banho e tosa'],
  ['HYGIENIC_GROOMING', 'Tosa higiênica'],
  ['HYDRATION', 'Hidratação'],
  ['NAIL_TRIMMING', 'Corte de unhas'],
  ['EAR_CLEANING', 'Limpeza de ouvidos'],
  ['TEETH_BRUSHING', 'Escovação de dentes'],
  ['OTHER', OTHER_TYPE_LABEL],
]);

export function serviceTypeLabel(code: string): string {
  return SERVICE_TYPE_LABELS.get(code) ?? OTHER_TYPE_LABEL;
}

export type ServiceRowView = {
  id: string;
  name: string;
  imageUrl: string | null;
  // "Banho · 45 min"
  metaLabel: string;
  // "R$ 54,90"
  priceLabel: string;
  // "Todos os portes" / "Porte: pequeno e médio"; null sem porte conhecido
  sizesLabel: string | null;
  // Caminho do agendamento (montado pelo controller com os paths)
  bookingTo: string;
};

export function toServiceRowView(service: StoreService, bookingTo: string): ServiceRowView {
  return {
    id: service.id,
    name: service.name,
    imageUrl: service.imageUrl,
    metaLabel: `${serviceTypeLabel(service.type)} · ${formatDuration(service.durationMinutes)}`,
    priceLabel: formatCents(service.priceCents),
    sizesLabel: acceptedSizesLabel(service.acceptedSizes),
    bookingTo,
  };
}

// Nome acessível do "Agendar" de uma linha (o texto visível vem primeiro: WCAG 2.5.3)
export function bookLabel(serviceName: string): string {
  return `${BOOK_LABEL} ${serviceName}`;
}

// Texto anunciado (role="status") quando uma página de serviços é aplicada
export function servicesSummary(count: number): string {
  return count === 1 ? '1 serviço' : `${count} serviços`;
}
