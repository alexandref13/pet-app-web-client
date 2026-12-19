const MINUTES_PER_HOUR = 60;

// Duração de serviço (porta do mobile): 45 → "45 min", 60 → "1 h", 90 → "1 h 30 min"
export function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}
