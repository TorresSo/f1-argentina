import { api } from './client';
import type { Race } from './types';

export interface TournamentUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthResult {
  user: TournamentUser;
  token: string;
}

export interface Prediction {
  userId: string;
  season: number;
  round: number;
  top10: string[];
  submittedAt: string;
  locksAt: string;
  locked: boolean;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  totalPoints: number;
  wins: number;
  podiums: number;
  perfectRaces: number;
  position: number;
}

export interface ProfileHistoryItem {
  season: number;
  round: number;
  raceName: string;
  points: number;
  position: number | null;
}

export interface UserProfile {
  user: TournamentUser;
  totalPoints: number;
  position: number;
  wins: number;
  podiums: number;
  perfectRaces: number;
  history: ProfileHistoryItem[];
}

export async function authRegister(email: string, password: string, name: string): Promise<AuthResult> {
  const { data } = await api.post<AuthResult>('/auth/register', { email, password, name });
  return data;
}

export async function authLogin(email: string, password: string): Promise<AuthResult> {
  const { data } = await api.post<AuthResult>('/auth/login', { email, password });
  return data;
}

export async function fetchNextPrediction(): Promise<{
  race: Race;
  prediction: Prediction;
}> {
  const { data } = await api.get<{ race: Race; prediction: Prediction }>(
    '/tournament/me/next-prediction',
  );
  return data;
}

export async function savePrediction(
  round: number,
  top10: string[],
): Promise<Prediction> {
  const { data } = await api.put<{ prediction: Prediction }>(
    `/tournament/me/predictions/${round}`,
    { top10 },
  );
  return data.prediction;
}

export async function fetchLeaderboard(
  scope: 'global' | 'weekly' | 'annual' = 'global',
): Promise<LeaderboardEntry[]> {
  const { data } = await api.get<{ entries: LeaderboardEntry[] }>('/tournament/leaderboard', {
    params: { scope },
  });
  return data.entries;
}

export async function fetchProfile(): Promise<UserProfile> {
  const { data } = await api.get<{ profile: UserProfile }>('/tournament/me/profile');
  return data.profile;
}
