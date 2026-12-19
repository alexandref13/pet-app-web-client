// Datas civis "AAAA-MM-DD" de São Paulo em texto, formatadas à mão (dia da semana pela conta UTC, nunca o fuso do
// navegador). Usadas pelo agendamento (WC-005), pela Agenda (WC-007) e pelo Início (WC-012). Entrada fora do formato
// volta como veio
const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const WEEKDAY_LONG = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'] as const;
const MONTH_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;
const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

type DateParts = { year: number; day: number; month: number; weekday: number };

function parseDate(iso: string): DateParts | null {
  const match = ISO_DATE_PATTERN.exec(iso);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { year, day, month, weekday };
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "2026-12-05" → "Sáb"
export function formatWeekdayShort(iso: string): string {
  const parts = parseDate(iso);
  return parts ? WEEKDAY_SHORT[parts.weekday] : iso;
}

// "2026-12-05" → "5/12"
export function formatDayMonthNumeric(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${parts.day}/${parts.month}` : iso;
}

// "2026-12-05" → "05/12"
export function formatDayMonthPadded(iso: string): string {
  const match = ISO_DATE_PATTERN.exec(iso);
  return match ? `${match[3]}/${match[2]}` : iso;
}

// "2026-12-05" → "5 de dezembro"
export function formatDayMonthLong(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${parts.day} de ${MONTH_LONG[parts.month - 1]}` : iso;
}

// "2026-12-05" → "sábado, 5 de dezembro"
export function formatWeekdayDayMonth(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${WEEKDAY_LONG[parts.weekday]}, ${formatDayMonthLong(iso)}` : iso;
}

// "2026-12-05" → "Sábado, 5 de dezembro"
export function formatWeekdayDayMonthCapitalized(iso: string): string {
  return capitalize(formatWeekdayDayMonth(iso));
}

// "2026-12-05" → "sábado, 5 de dezembro de 2026"
export function formatWeekdayDayMonthYear(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${formatWeekdayDayMonth(iso)} de ${parts.year}` : iso;
}

// "2026-12-05" → "Sábado, 5 de dezembro de 2026"
export function formatWeekdayDayMonthYearCapitalized(iso: string): string {
  return capitalize(formatWeekdayDayMonthYear(iso));
}

// "2026-12-05" → "Sáb, 5 dez"
export function formatShortDate(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${WEEKDAY_SHORT[parts.weekday]}, ${parts.day} ${MONTH_SHORT[parts.month - 1]}` : iso;
}
