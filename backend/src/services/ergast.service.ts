import axios from 'axios';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { cached } from '../utils/cache';
import { ergastDateTimeToArg } from '../utils/timezone';
import { countryToISO, nationalityToISO } from '../utils/countries';
import type {
  Race,
  RaceSession,
  DriverStanding,
  ConstructorStanding,
  SessionResultRow,
  SessionKey,
} from '../types/f1';

const http = axios.create({
  baseURL: env.ERGAST_BASE_URL,
  timeout: 10_000,
  headers: { Accept: 'application/json' },
});

http.interceptors.response.use(
  (r) => r,
  (err) => {
    logger.warn({ url: err.config?.url, status: err.response?.status }, 'ergast error');
    return Promise.reject(err);
  }
);

// ---------- helpers ----------

const SESSION_LABELS: Record<SessionKey, string> = {
  fp1: 'Práctica Libre 1',
  fp2: 'Práctica Libre 2',
  fp3: 'Práctica Libre 3',
  sprintShootout: 'Sprint Shootout',
  sprint: 'Sprint',
  qualifying: 'Clasificación',
  race: 'Carrera',
};

function buildSessions(r: any): RaceSession[] {
  const list: Array<{ key: SessionKey; date?: string; time?: string }> = [
    { key: 'fp1', date: r.FirstPractice?.date, time: r.FirstPractice?.time },
    { key: 'fp2', date: r.SecondPractice?.date, time: r.SecondPractice?.time },
    { key: 'fp3', date: r.ThirdPractice?.date, time: r.ThirdPractice?.time },
    // Jolpica usa "SprintQualifying" como shootout
    { key: 'sprintShootout', date: r.SprintQualifying?.date, time: r.SprintQualifying?.time },
    { key: 'sprint', date: r.Sprint?.date, time: r.Sprint?.time },
    { key: 'qualifying', date: r.Qualifying?.date, time: r.Qualifying?.time },
    { key: 'race', date: r.date, time: r.time },
  ];

  return list
    .map((s) => {
      const startsAt = ergastDateTimeToArg(s.date, s.time);
      if (!startsAt) return null;
      return { key: s.key, label: SESSION_LABELS[s.key], startsAt };
    })
    .filter((s): s is RaceSession => s !== null);
}

function shortName(raceName: string): string {
  // "Italian Grand Prix" → "Italia"
  return raceName
    .replace(/Grand Prix/i, '')
    .replace(/Gran Premio de/i, '')
    .trim();
}

function spanishRaceName(raceName: string, country: string): string {
  return `Gran Premio de ${country === 'UAE' ? 'Abu Dabi' : country}`;
}

function mapRace(r: any): Race {
  const sessions = buildSessions(r);
  const race = sessions.find((s) => s.key === 'race')!;
  const country: string = r.Circuit?.Location?.country ?? '';

  return {
    season: Number(r.season),
    round: Number(r.round),
    name: spanishRaceName(r.raceName, country),
    shortName: shortName(r.raceName),
    circuit: {
      id: r.Circuit?.circuitId,
      name: r.Circuit?.circuitName,
      locality: r.Circuit?.Location?.locality ?? '',
      country,
      countryCode: countryToISO(country),
      lat: r.Circuit?.Location?.lat ? Number(r.Circuit.Location.lat) : undefined,
      lng: r.Circuit?.Location?.long ? Number(r.Circuit.Location.long) : undefined,
    },
    sessions,
    raceStartsAt: race.startsAt,
    isUpcoming: new Date(race.startsAt.iso).getTime() > Date.now(),
    isLive: false, // se calcula con OpenF1 / ventana ±3h
  };
}

// ---------- API ----------

export async function getSeasonSchedule(season: number | 'current' = 'current'): Promise<Race[]> {
  return cached(`ergast:schedule:${season}`, env.CACHE_TTL_SCHEDULE, async () => {
    const { data } = await http.get(`/${season}.json`);
    const races: any[] = data?.MRData?.RaceTable?.Races ?? [];
    return races.map(mapRace);
  });
}

export async function getNextRace(): Promise<Race | null> {
  const schedule = await getSeasonSchedule('current');
  const now = Date.now();
  return schedule.find((r) => new Date(r.raceStartsAt.iso).getTime() > now) ?? null;
}

export async function getRaceByRound(season: number | 'current', round: number): Promise<Race | null> {
  const schedule = await getSeasonSchedule(season);
  return schedule.find((r) => r.round === round) ?? null;
}

export async function getDriverStandings(season: number | 'current' = 'current'): Promise<DriverStanding[]> {
  return cached(`ergast:drivers:${season}`, env.CACHE_TTL_STANDINGS, async () => {
    const { data } = await http.get(`/${season}/driverstandings.json`);
    const list: any[] = data?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings ?? [];

    return list.map((s: any): DriverStanding => ({
      position: Number(s.position),
      points: Number(s.points),
      wins: Number(s.wins),
      driver: {
        id: s.Driver.driverId,
        code: s.Driver.code ?? s.Driver.familyName.slice(0, 3).toUpperCase(),
        firstName: s.Driver.givenName,
        lastName: s.Driver.familyName,
        nationality: s.Driver.nationality,
        nationalityCode: nationalityToISO(s.Driver.nationality),
        permanentNumber: s.Driver.permanentNumber ? Number(s.Driver.permanentNumber) : undefined,
      },
      team: {
        id: s.Constructors?.[0]?.constructorId,
        name: s.Constructors?.[0]?.name,
      },
    }));
  });
}

export async function getConstructorStandings(season: number | 'current' = 'current'): Promise<ConstructorStanding[]> {
  return cached(`ergast:constructors:${season}`, env.CACHE_TTL_STANDINGS, async () => {
    const { data } = await http.get(`/${season}/constructorstandings.json`);
    const list: any[] = data?.MRData?.StandingsTable?.StandingsLists?.[0]?.ConstructorStandings ?? [];

    const leaderPoints = list[0] ? Number(list[0].points) : 0;

    return list.map((s: any): ConstructorStanding => ({
      position: Number(s.position),
      points: Number(s.points),
      wins: Number(s.wins),
      pointsBehindLeader: leaderPoints - Number(s.points),
      team: {
        id: s.Constructor.constructorId,
        name: s.Constructor.name,
        nationality: s.Constructor.nationality,
        nationalityCode: nationalityToISO(s.Constructor.nationality),
      },
    }));
  });
}

export async function getRaceResults(
  season: number | 'current',
  round: number,
): Promise<SessionResultRow[]> {
  return cached(`ergast:results:${season}:${round}`, env.CACHE_TTL_RESULTS, async () => {
    const { data } = await http.get(`/${season}/${round}/results.json`);
    const results: any[] = data?.MRData?.RaceTable?.Races?.[0]?.Results ?? [];

    return results.map((r: any): SessionResultRow => ({
      position: r.position ? Number(r.position) : null,
      driverId: r.Driver?.driverId,
      driverCode: r.Driver?.code ?? r.Driver?.familyName?.slice(0, 3).toUpperCase(),
      driverName: `${r.Driver?.givenName} ${r.Driver?.familyName}`,
      team: r.Constructor?.name,
      time: r.Time?.time ?? r.status,
      status: r.status,
      points: r.points ? Number(r.points) : 0,
      fastestLap: r.FastestLap?.rank === '1',
    }));
  });
}

export async function getQualifyingResults(
  season: number | 'current',
  round: number,
): Promise<SessionResultRow[]> {
  return cached(`ergast:qualy:${season}:${round}`, env.CACHE_TTL_RESULTS, async () => {
    const { data } = await http.get(`/${season}/${round}/qualifying.json`);
    const results: any[] = data?.MRData?.RaceTable?.Races?.[0]?.QualifyingResults ?? [];

    return results.map((r: any): SessionResultRow => ({
      position: r.position ? Number(r.position) : null,
      driverId: r.Driver?.driverId,
      driverCode: r.Driver?.code ?? r.Driver?.familyName?.slice(0, 3).toUpperCase(),
      driverName: `${r.Driver?.givenName} ${r.Driver?.familyName}`,
      team: r.Constructor?.name,
      time: r.Q3 ?? r.Q2 ?? r.Q1,
    }));
  });
}
