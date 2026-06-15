/**
 * Contratos del módulo Torneo (Prode).
 */

export interface TournamentUser {
  id: string;          // UUID generado en cliente
  name: string;        // nombre/apodo
  createdAt: string;
}

export interface Prediction {
  userId: string;
  season: number;
  round: number;
  top10: string[];     // 10 driverIds en orden 1°…10°
  submittedAt: string;
  locksAt: string;     // iso del momento en que se cierra (carrera - 5 min)
  locked: boolean;
}

export interface RaceScore {
  userId: string;
  season: number;
  round: number;
  points: number;
  exactPositions: number;
  inTop10: number;
  winnerCorrect: boolean;
  podiumCorrect: boolean;
  top3Exact: boolean;
  scoredAt: string;
}

export interface LeaderboardEntry {
  userId: string;
  name: string;
  totalPoints: number;
  wins: number;          // veces que fue #1 del ranking
  podiums: number;       // veces top-3 del ranking
  perfectRaces: number;  // GP con top3 exacto
  position: number;      // posición en este ranking
}

export interface UserProfile {
  user: TournamentUser;
  totalPoints: number;
  position: number;
  wins: number;
  podiums: number;
  perfectRaces: number;
  history: Array<{
    season: number;
    round: number;
    raceName: string;
    points: number;
    position: number | null;
  }>;
}

export type LeaderboardScope = 'global' | 'weekly' | 'annual';
