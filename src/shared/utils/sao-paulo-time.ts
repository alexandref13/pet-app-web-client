// Horário de Brasília sem dependência: o offset vem do Intl (nunca de um -03:00 fixo) e nunca do fuso do navegador
export const SAO_PAULO_TIME_ZONE = 'America/Sao_Paulo';

const MS_PER_MINUTE = 60_000;
const MS_PER_SECOND = 1000;

// hourCycle h23 evita "24" à meia-noite; um formatador só, criado sob demanda
let formatter: Intl.DateTimeFormat | null = null;

function getFormatter(): Intl.DateTimeFormat {
  formatter ??= new Intl.DateTimeFormat('en-US', {
    timeZone: SAO_PAULO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  return formatter;
}

type Parts = { year: number; month: number; day: number; hour: number; minute: number; second: number };

// Lê formatToParts (nunca interpreta o texto formatado)
function zonedParts(epochMs: number): Parts {
  const values: Record<string, number> = {};
  for (const part of getFormatter().formatToParts(new Date(epochMs))) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return {
    year: values.year ?? 0,
    month: values.month ?? 0,
    day: values.day ?? 0,
    hour: values.hour ?? 0,
    minute: values.minute ?? 0,
    second: values.second ?? 0,
  };
}

function pad(value: number, size = 2): string {
  return String(value).padStart(size, '0');
}

export type SaoPauloDateTime = { date: string; time: string };

// "2026-12-01T12:00:00Z" → { date: "2026-12-01", time: "09:00" }; instante ilegível → null
export function toSaoPauloDateTime(instant: string): SaoPauloDateTime | null {
  const epochMs = Date.parse(instant);
  if (Number.isNaN(epochMs)) return null;
  const parts = zonedParts(epochMs);
  return {
    date: `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}`,
    time: `${pad(parts.hour)}:${pad(parts.minute)}`,
  };
}

// Data civil (AAAA-MM-DD) de São Paulo no instante `now`
export function saoPauloToday(now: Date): string {
  const parts = zonedParts(now.getTime());
  return `${pad(parts.year, 4)}-${pad(parts.month)}-${pad(parts.day)}`;
}

// Offset de São Paulo em minutos no instante dado (-180 hoje): relógio de parede em UTC − instante, em segundos inteiros
export function saoPauloOffsetMinutes(epochMs: number): number {
  const parts = zonedParts(epochMs);
  const wallAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  const truncated = Math.floor(epochMs / MS_PER_SECOND) * MS_PER_SECOND;
  return (wallAsUtc - truncated) / MS_PER_MINUTE;
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Data e hora de parede de São Paulo → instante UTC "AAAA-MM-DDTHH:mm:ssZ".
 * Duas passagens deixam o resultado correto mesmo quando o offset muda entre o palpite e o instante.
 * Um horário que não existiu (lacuna do horário de verão histórico) resolve para o offset posterior.
 * Entrada inválida → null.
 */
export function saoPauloLocalToInstant(date: string, time: string): string | null {
  const dateMatch = DATE_PATTERN.exec(date);
  const timeMatch = TIME_PATTERN.exec(time);
  if (!dateMatch || !timeMatch) return null;
  const [year, month, day] = [Number(dateMatch[1]), Number(dateMatch[2]), Number(dateMatch[3])];
  const [hour, minute] = [Number(timeMatch[1]), Number(timeMatch[2])];
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(guess);
  // Rejeita dias que não existem (2026-02-30)
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  const first = guess - saoPauloOffsetMinutes(guess) * MS_PER_MINUTE;
  const second = guess - saoPauloOffsetMinutes(first) * MS_PER_MINUTE;
  return new Date(second).toISOString().replace(/\.\d{3}Z$/, 'Z');
}
