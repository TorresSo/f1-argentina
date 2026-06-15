import { api } from './client';
import type { ConstructorStanding, DriverStanding } from './types';

export async function fetchDriverStandings(): Promise<DriverStanding[]> {
  const { data } = await api.get<{ standings: DriverStanding[] }>('/standings/drivers');
  return data.standings;
}

export async function fetchConstructorStandings(): Promise<ConstructorStanding[]> {
  const { data } = await api.get<{ standings: ConstructorStanding[] }>('/standings/constructors');
  return data.standings;
}
