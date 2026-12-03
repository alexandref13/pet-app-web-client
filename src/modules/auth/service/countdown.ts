const SECONDS_PER_MINUTE = 60;

// 60 → "1:00", 9 → "0:09"
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / SECONDS_PER_MINUTE);
  return `${minutes}:${String(safe % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}
