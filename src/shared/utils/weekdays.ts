import { sortWeekdays, type Weekday } from '@/data/models/weekday';

export const WEEKDAY_SHORT_LABELS: Record<Weekday, string> = {
  MONDAY: 'Seg',
  TUESDAY: 'Ter',
  WEDNESDAY: 'Qua',
  THURSDAY: 'Qui',
  FRIDAY: 'Sex',
  SATURDAY: 'Sáb',
  SUNDAY: 'Dom',
};

export const WEEKDAY_NAMES: Record<Weekday, string> = {
  MONDAY: 'segunda',
  TUESDAY: 'terça',
  WEDNESDAY: 'quarta',
  THURSDAY: 'quinta',
  FRIDAY: 'sexta',
  SATURDAY: 'sábado',
  SUNDAY: 'domingo',
};

// "Seg, Qua, Sex" (segunda a domingo, qualquer que seja a ordem recebida)
export function formatWeekdaysShort(days: readonly Weekday[]): string {
  return sortWeekdays(days)
    .map((day) => WEEKDAY_SHORT_LABELS[day])
    .join(', ');
}

// "Segunda, quarta e sexta": nomes completos para leitor de tela
export function formatWeekdaysSpoken(days: readonly Weekday[]): string {
  const names = sortWeekdays(days).map((day) => WEEKDAY_NAMES[day]);
  const text = names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}` : (names[0] ?? '');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Rótulos de grupo e legenda do formulário de horários (WEB-005)
export const WEEKDAY_LABELS: Record<Weekday, string> = {
  MONDAY: 'Segunda',
  TUESDAY: 'Terça',
  WEDNESDAY: 'Quarta',
  THURSDAY: 'Quinta',
  FRIDAY: 'Sexta',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
};
