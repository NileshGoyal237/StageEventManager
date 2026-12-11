import { useEffect, useRef, useState } from 'react';

/**
 * Formats an ISO timestamp as HH:mm (24h local event time).
 */
export function formatTimeHHMM(isoString: string): string {
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  if (match) {
    return `${match[1]}:${match[2]}`;
  }
  const d = new Date(isoString);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

/**
 * Formats remaining seconds as MM:SS.
 */
export function formatMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Splits remaining seconds into days, hours, minutes, seconds.
 */
export function splitCountdown(totalSeconds: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
} {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(clamped / 86400);
  const hours = Math.floor((clamped % 86400) / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  return { days, hours, minutes, seconds };
}

/**
 * Hook that returns an estimated current server timestamp (ms),
 * re-synchronized whenever a new `serverTimeIso` arrives from /status polling.
 */
export function useSyncedServerNow(serverTimeIso: string | undefined, freezeForStatic = false): number {
  const serverMs = serverTimeIso ? Date.parse(serverTimeIso) : Date.now();
  const syncRef = useRef<{ serverMs: number; clientMs: number }>({
    serverMs,
    clientMs: Date.now(),
  });
  const [nowMs, setNowMs] = useState<number>(serverMs);

  useEffect(() => {
    if (!serverTimeIso) return;
    const parsed = Date.parse(serverTimeIso);
    syncRef.current = {
      serverMs: parsed,
      clientMs: Date.now(),
    };
    setNowMs(parsed);
  }, [serverTimeIso]);

  useEffect(() => {
    if (freezeForStatic) return;
    const id = window.setInterval(() => {
      const elapsed = Date.now() - syncRef.current.clientMs;
      setNowMs(syncRef.current.serverMs + elapsed);
    }, 1000);
    return () => window.clearInterval(id);
  }, [freezeForStatic]);

  return nowMs;
}
