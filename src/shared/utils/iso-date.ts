// Datas civis como texto "AAAA-MM-DD"; a conta usa só UTC (nunca o fuso do navegador)
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

function toUtcMs(iso: string): number | null {
  const match = ISO_DATE.exec(iso);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  // Ida e volta: 2026-02-30 vira 2026-03-02 e é recusada
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return ms;
}

export function isIsoDate(value: string): boolean {
  return toUtcMs(value) !== null;
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

// Soma (ou subtrai) dias a uma data válida; data inválida devolve a entrada
export function addDaysToIsoDate(iso: string, days: number): string {
  const ms = toUtcMs(iso);
  return ms === null ? iso : fromUtcMs(ms + days * MS_PER_DAY);
}

// Negativo, zero ou positivo (datas válidas no formato AAAA-MM-DD ordenam como texto)
export function compareIsoDates(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

const longFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

// "terça-feira, 1 de dezembro de 2026"
export function formatLongDate(iso: string): string {
  const ms = toUtcMs(iso);
  return ms === null ? iso : longFormatter.format(new Date(ms));
}

// "01/12/2026" (manual, sem Intl)
export function formatShortDate(iso: string): string {
  const match = ISO_DATE.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso;
}

// "Hoje" no horário local do navegador (AAAA-MM-DD): limite do calendário e da validação da data de nascimento
export function localIsoToday(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
