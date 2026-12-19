import { addDaysToIsoDate } from '@/shared/utils/iso-date';

// Janela de agendamento (MOB-018): hoje .. hoje+59 em São Paulo, pedida em páginas de 15 dias (≤ 4 páginas)
export const BOOKING_HORIZON_DAYS = 60;
export const AVAILABILITY_PAGE_DAYS = 15;
export const AVAILABILITY_MAX_PAGES = Math.ceil(BOOKING_HORIZON_DAYS / AVAILABILITY_PAGE_DAYS);

// Último dia que o site pede (nunca passa da janela do backend, today+60)
export function lastBookableDate(from: string): string {
  return addDaysToIsoDate(from, BOOKING_HORIZON_DAYS - 1);
}

// Intervalo (inclusivo) de uma página: pageFrom .. pageFrom+14, cortado no último dia da janela
export function availabilityRange(pageFrom: string, from: string): { from: string; to: string } {
  const pageEnd = addDaysToIsoDate(pageFrom, AVAILABILITY_PAGE_DAYS - 1);
  const last = lastBookableDate(from);
  // Datas AAAA-MM-DD comparam em ordem alfabética
  return { from: pageFrom, to: pageEnd < last ? pageEnd : last };
}

// Início da página seguinte, ou undefined quando a janela acabou
export function nextAvailabilityFrom(pageFrom: string, from: string): string | undefined {
  const next = addDaysToIsoDate(pageFrom, AVAILABILITY_PAGE_DAYS);
  return next > lastBookableDate(from) ? undefined : next;
}

// Junta os dias das páginas carregadas (em ordem), sem repetir a mesma data
export function mergeDays<T extends { date: string }>(pages: readonly { days: readonly T[] }[]): T[] {
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.days)
    .filter((day) => {
      if (seen.has(day.date)) return false;
      seen.add(day.date);
      return true;
    });
}
