import axios from 'axios';
import { env } from '../config/env';
import { cached } from '../utils/cache';

const http = axios.create({
  baseURL: env.OPENF1_BASE_URL,
  timeout: 10_000,
  headers: { Accept: 'application/json' },
});

export interface LiveSession {
  session_key: number;
  session_name: string;
  session_type: string;
  meeting_key: number;
  circuit_short_name: string;
  date_start: string;
  date_end: string;
  country_code: string;
}

export interface LivePosition {
  driver_number: number;
  position: number;
  date: string;
}

/**
 * Devuelve la sesión activa "ahora" (si la hay).
 * OpenF1 sirve sesiones por ventana temporal.
 */
export async function getCurrentSession(): Promise<LiveSession | null> {
  return cached('openf1:current-session', 15, async () => {
    const { data } = await http.get<LiveSession[]>('/sessions', {
      params: { date_start: '<=' + new Date().toISOString(), date_end: '>=' + new Date().toISOString() },
    });
    return Array.isArray(data) && data.length > 0 ? data[data.length - 1] : null;
  });
}

export async function getLivePositions(sessionKey: number): Promise<LivePosition[]> {
  return cached(`openf1:positions:${sessionKey}`, 5, async () => {
    const { data } = await http.get<LivePosition[]>('/position', {
      params: { session_key: sessionKey },
    });
    // OpenF1 devuelve histórico; nos quedamos con la última posición de cada piloto
    const byDriver = new Map<number, LivePosition>();
    for (const p of data) {
      const prev = byDriver.get(p.driver_number);
      if (!prev || new Date(p.date) > new Date(prev.date)) byDriver.set(p.driver_number, p);
    }
    return Array.from(byDriver.values()).sort((a, b) => a.position - b.position);
  });
}
