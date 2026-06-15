import { api } from './client';
import type { Race } from './types';

export async function fetchSchedule(season?: number): Promise<Race[]> {
  const { data } = await api.get<{ races: Race[] }>('/schedule', {
    params: season ? { season } : undefined,
  });
  return data.races;
}

export async function fetchNextRace(): Promise<Race> {
  const { data } = await api.get<{ race: Race }>('/schedule/next');
  return data.race;
}

export async function fetchRace(round: number, season?: number) {
  const { data } = await api.get<{ race: Race; weather: any }>(`/race/${round}`, {
    params: season ? { season } : undefined,
  });
  return data;
}

export async function fetchResults(round: number, session: 'race' | 'qualifying' = 'race') {
  const { data } = await api.get<{ results: any[] }>(`/race/${round}/results`, {
    params: { session },
  });
  return data.results;
}
