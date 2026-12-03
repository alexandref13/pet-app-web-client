import { useCallback, useEffect, useRef, useState } from 'react';

export const RESEND_AVAILABLE_ANNOUNCEMENT = 'Você já pode reenviar o código.';
const DEFAULT_SECONDS = 60;
const TICK_MS = 1000;

type UseResendCountdownParams = {
  seconds?: number;
  // Espera inicial: 60 s quando um código acabou de ser enviado; 0 = reenvio já disponível
  initialSeconds?: number;
  now?: () => number;
};

function remaining(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / TICK_MS));
}

// Baseado em horário (não em contagem de ticks): continua certo com a aba em segundo plano.
// `announcement` vai para uma região role="status" quando a espera acaba.
export function useResendCountdown({
  seconds = DEFAULT_SECONDS,
  initialSeconds = seconds,
  now = Date.now,
}: UseResendCountdownParams = {}) {
  const nowRef = useRef(now);
  const [endsAt, setEndsAt] = useState(() => now() + initialSeconds * TICK_MS);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    nowRef.current = now;
  }, [now]);

  useEffect(() => {
    if (remaining(endsAt, nowRef.current()) === 0) return undefined;
    const interval = setInterval(() => {
      const left = remaining(endsAt, nowRef.current());
      setSecondsLeft(left);
      if (left === 0) {
        clearInterval(interval);
        setAnnouncement(RESEND_AVAILABLE_ANNOUNCEMENT);
      }
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [endsAt]);

  // waitSeconds: espera diferente da padrão (ex.: Retry-After de um 429)
  const restart = useCallback(
    (waitSeconds: number = seconds) => {
      setAnnouncement('');
      setEndsAt(nowRef.current() + waitSeconds * TICK_MS);
      setSecondsLeft(waitSeconds);
    },
    [seconds],
  );

  return { secondsLeft, isCoolingDown: secondsLeft > 0, restart, announcement };
}
