import { useEffect, useState } from 'react';

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isPast: boolean;
}

function diff(targetIso: string): CountdownParts {
  const target = new Date(targetIso).getTime();
  const now = Date.now();
  const totalMs = target - now;
  const isPast = totalMs <= 0;
  const safe = Math.max(0, totalMs);

  return {
    days: Math.floor(safe / 86_400_000),
    hours: Math.floor((safe % 86_400_000) / 3_600_000),
    minutes: Math.floor((safe % 3_600_000) / 60_000),
    seconds: Math.floor((safe % 60_000) / 1_000),
    totalMs,
    isPast,
  };
}

export function useCountdown(targetIso: string | undefined): CountdownParts | null {
  const [state, setState] = useState<CountdownParts | null>(
    targetIso ? diff(targetIso) : null,
  );

  useEffect(() => {
    if (!targetIso) {
      setState(null);
      return;
    }
    setState(diff(targetIso));
    const id = setInterval(() => setState(diff(targetIso)), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  return state;
}
