// Espejo del contrato del backend. Si cambia algo allá, actualizar acá.

export type SessionKey =
  | 'fp1' | 'fp2' | 'fp3'
  | 'sprintShootout' | 'sprint'
  | 'qualifying' | 'race';

export interface SessionTime {
  iso: string;
  argISO: string;
  date: string;
  time: string;
  dayLabel: string;
  fullLabel: string;
}

export interface RaceSession {
  key: SessionKey;
  label: string;
  startsAt: SessionTime;
}

export interface Circuit {
  id: string;
  name: string;
  locality: string;
  country: string;
  countryCode: string;
  lat?: number;
  lng?: number;
  lengthKm?: number;
  laps?: number;
  lapRecord?: { time: string; driver: string; year: number };
}

export interface Race {
  season: number;
  round: number;
  name: string;
  shortName: string;
  circuit: Circuit;
  sessions: RaceSession[];
  raceStartsAt: SessionTime;
  isUpcoming: boolean;
  isLive: boolean;
}

export interface DriverStanding {
  position: number;
  points: number;
  wins: number;
  driver: {
    id: string;
    code: string;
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
  driverCode: string;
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
