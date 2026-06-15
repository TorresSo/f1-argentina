/**
 * Contratos que sirve el backend al cliente móvil.
 * El front no toca los formatos crudos de Ergast/OpenF1; siempre llega esto.
 */

export type SessionKey =
  | 'fp1'
  | 'fp2'
  | 'fp3'
  | 'sprintShootout'
  | 'sprint'
  | 'qualifying'
  | 'race';

export interface SessionTime {
  iso: string;        // UTC
  argISO: string;     // GMT-3 con offset
  date: string;       // YYYY-MM-DD (Argentina)
  time: string;       // HH:mm   (Argentina)
  dayLabel: string;   // viernes, sábado…
  fullLabel: string;  // "viernes 5 de septiembre, 13:00"
}

export interface RaceSession {
  key: SessionKey;
  label: string;      // "Práctica Libre 1"
  startsAt: SessionTime;
}

export interface Circuit {
  id: string;
  name: string;
  locality: string;
  country: string;
  countryCode: string;   // ISO-2 — para banderas
  lat?: number;
  lng?: number;
  lengthKm?: number;
  laps?: number;
  lapRecord?: { time: string; driver: string; year: number };
}

export interface Race {
  season: number;
  round: number;
  name: string;          // "Gran Premio de Italia"
  shortName: string;     // "Italia"
  circuit: Circuit;
  sessions: RaceSession[];
  raceStartsAt: SessionTime;   // alias rápido del Race
  isUpcoming: boolean;
  isLive: boolean;
}

export interface DriverStanding {
  position: number;
  points: number;
  wins: number;
  driver: {
    id: string;
    code: string;        // "VER", "PIA"
    firstName: string;
    lastName: string;
    nationality: string;
    nationalityCode: string;
    permanentNumber?: number;
  };
  team: { id: string; name: string };
}

export interface ConstructorStanding {
  position: number;
  points: number;
  wins: number;
  pointsBehindLeader: number;
  team: {
    id: string;
    name: string;
    nationality: string;
    nationalityCode: string;
  };
}

export interface SessionResultRow {
  position: number | null;
  driverId: string;          // ID canónico de Ergast: "piastri", "max_verstappen"
  driverCode: string;        // 3 letras visibles: "PIA", "VER"
  driverName: string;
  team: string;
  time?: string;
  status?: string;
  points?: number;
  fastestLap?: boolean;
}

export interface WeatherSnapshot {
  tempC: number;
  feelsLikeC: number;
  description: string;
  icon: string;
  humidity: number;
  windKph: number;
}
