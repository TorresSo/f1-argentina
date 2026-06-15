import { pool } from '../config/database';
import { logger } from '../config/logger';
import {
  getDriverStandings,
  getNextRace,
  getRaceByRound,
  getRaceResults,
} from './ergast.service';
import { scorePrediction } from './scoring.service';
import type {
  LeaderboardEntry,
  LeaderboardScope,
  Prediction,
  TournamentUser,
  UserProfile,
} from '../types/tournament';

const LOCK_BEFORE_RACE_MS = 5 * 60 * 1000;

// ---------- Users ----------

export async function createUser(id: string, name: string): Promise<TournamentUser> {
  const trimmed = name.trim().slice(0, 24);
  if (!trimmed) throw httpError(400, 'El nombre no puede estar vacío');

  const { rows } = await pool.query<{ id: string; name: string; created_at: string }>(
    `INSERT INTO tournament_users (id, name)
     VALUES ($1, $2)
     ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name
     RETURNING id, name, created_at`,
    [id, trimmed],
  );
  return { id: rows[0].id, name: rows[0].name, createdAt: rows[0].created_at };
}

export async function getUser(id: string): Promise<TournamentUser | null> {
  const { rows } = await pool.query<{ id: string; name: string; created_at: string }>(
    `SELECT id, name, created_at FROM tournament_users WHERE id = $1`,
    [id],
  );
  if (rows.length === 0) return null;
  return { id: rows[0].id, name: rows[0].name, createdAt: rows[0].created_at };
}

// ---------- Predictions ----------

function locksAtFor(raceIso: string): string {
  return new Date(new Date(raceIso).getTime() - LOCK_BEFORE_RACE_MS).toISOString();
}

export async function getPrediction(
  userId: string,
  season: number,
  round: number,
): Promise<Prediction | null> {
  const { rows } = await pool.query<{
    user_id: string;
    season: number;
    round: number;
    top10: string[];
    submitted_at: string;
  }>(
    `SELECT user_id, season, round, top10, submitted_at
     FROM predictions WHERE user_id = $1 AND season = $2 AND round = $3`,
    [userId, season, round],
  );
  if (rows.length === 0) return null;

  const race = await getRaceByRound(season, round);
  if (!race) return null;
  const locksAt = locksAtFor(race.raceStartsAt.iso);

  return {
    userId: rows[0].user_id,
    season: rows[0].season,
    round: rows[0].round,
    top10: rows[0].top10,
    submittedAt: rows[0].submitted_at,
    locksAt,
    locked: Date.now() >= new Date(locksAt).getTime(),
  };
}

export async function getNextPrediction(userId: string): Promise<{
  prediction: Prediction | null;
  race: NonNullable<Awaited<ReturnType<typeof getNextRace>>>;
} | null> {
  const race = await getNextRace();
  if (!race) return null;

  const prediction = await getPrediction(userId, race.season, race.round);
  if (prediction) return { prediction, race };

  // todavía no pronosticó pero devolvemos shape vacío con locksAt
  return {
    race,
    prediction: {
      userId,
      season: race.season,
      round: race.round,
      top10: [],
      submittedAt: '',
      locksAt: locksAtFor(race.raceStartsAt.iso),
      locked: false,
    },
  };
}

export async function upsertPrediction(
  userId: string,
  season: number,
  round: number,
  top10: string[],
): Promise<Prediction> {
  if (!Array.isArray(top10) || top10.length !== 10) {
    throw httpError(400, 'El pronóstico debe tener exactamente 10 pilotos');
  }
  const unique = new Set(top10);
  if (unique.size !== 10) {
    throw httpError(400, 'No podés repetir pilotos en el Top 10');
  }

  const user = await getUser(userId);
  if (!user) throw httpError(404, 'Usuario no encontrado');

  const race = await getRaceByRound(season, round);
  if (!race) throw httpError(404, 'Carrera no encontrada');

  const locksAtIso = locksAtFor(race.raceStartsAt.iso);
  if (Date.now() >= new Date(locksAtIso).getTime()) {
    throw httpError(403, 'Los pronósticos cerraron 5 min antes de la carrera');
  }

  // Anti-tamper: los driverIds tienen que existir en los standings actuales.
  // Esto previene typos del cliente y exploits tipo top10: ["fake-driver", ...]
  // que después no matchearían y darían 0 puntos siempre.
  const standings = await getDriverStandings('current');
  const validIds = new Set(standings.map((s) => s.driver.id.toLowerCase()));
  const invalid = top10.filter((id) => !validIds.has(id.toLowerCase()));
  if (invalid.length > 0) {
    throw httpError(400, `Pilotos no reconocidos: ${invalid.join(', ')}`);
  }

  await pool.query(
    `INSERT INTO predictions (user_id, season, round, top10, submitted_at)
     VALUES ($1, $2, $3, $4, NOW())
     ON CONFLICT (user_id, season, round)
     DO UPDATE SET top10 = EXCLUDED.top10, submitted_at = EXCLUDED.submitted_at`,
    [userId, season, round, top10],
  );

  return {
    userId,
    season,
    round,
    top10,
    submittedAt: new Date().toISOString(),
    locksAt: locksAtIso,
    locked: false,
  };
}

// ---------- Scoring ----------

/**
 * Puntúa una carrera ya finalizada: trae resultados oficiales,
 * recorre todas las predicciones y persiste los scores.
 * Si la carrera ya fue puntuada, no hace nada (idempotente).
 */
export async function scoreRace(season: number, round: number): Promise<{ scored: number }> {
  const results = await getRaceResults(season, round);
  if (results.length < 3) return { scored: 0 };

  // El front guarda predicciones usando driver.id (ej. "piastri", "max_verstappen").
  // Ergast también devuelve driverId en los resultados — matcheamos por ese campo.
  // Si por algún motivo viene vacío, caemos a code en lowercase como último recurso.
  const top10 = results
    .filter((r) => r.position !== null && (r.position as number) <= 10)
    .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
    .map((r) => normalizeDriverId(r.driverId, r.driverCode));

  if (top10.length < 3) return { scored: 0 };
  if (top10.some((id) => !id)) {
    logger.error({ season, round, top10 }, 'no se pudo normalizar el top 10 — abortando scoring');
    return { scored: 0 };
  }

  const { rows: preds } = await pool.query<{ user_id: string; top10: string[] }>(
    `SELECT user_id, top10 FROM predictions WHERE season = $1 AND round = $2
     AND NOT EXISTS (SELECT 1 FROM race_scores rs
                     WHERE rs.user_id = predictions.user_id
                       AND rs.season = predictions.season
                       AND rs.round = predictions.round)`,
    [season, round],
  );

  let scored = 0;
  for (const p of preds) {
    const breakdown = scorePrediction(
      p.top10.map((d) => normalizeDriverId(d, d)),
      top10,
    );

    await pool.query(
      `INSERT INTO race_scores
         (user_id, season, round, points, exact_positions, in_top10,
          winner_correct, podium_correct, top3_exact)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (user_id, season, round) DO NOTHING`,
      [
        p.user_id, season, round,
        breakdown.total,
        breakdown.exactPositions,
        breakdown.inTop10,
        breakdown.winnerCorrect,
        breakdown.podiumCorrect,
        breakdown.top3Exact,
      ],
    );
    scored += 1;
  }
  logger.info({ season, round, scored }, 'race scoring ok');
  return { scored };
}

function normalizeDriverId(driverId?: string | null, fallback?: string | null): string {
  const raw = driverId ?? fallback ?? '';
  return raw.toLowerCase().trim();
}

// ---------- Leaderboard ----------

export async function getLeaderboard(scope: LeaderboardScope = 'global'): Promise<LeaderboardEntry[]> {
  const whereClause = scope === 'weekly'
    ? `WHERE rs.scored_at > NOW() - INTERVAL '7 days'`
    : scope === 'annual'
    ? `WHERE rs.season = EXTRACT(YEAR FROM NOW())`
    : '';

  const { rows } = await pool.query<{
    user_id: string;
    name: string;
    total_points: string;
    wins: string;
    podiums: string;
    perfect_races: string;
  }>(
    `WITH per_race AS (
       SELECT rs.user_id, rs.season, rs.round, rs.points, rs.top3_exact,
              RANK() OVER (PARTITION BY rs.season, rs.round ORDER BY rs.points DESC) AS race_rank
       FROM race_scores rs
       ${whereClause}
     )
     SELECT u.id AS user_id, u.name,
            COALESCE(SUM(pr.points), 0) AS total_points,
            COUNT(*) FILTER (WHERE pr.race_rank = 1) AS wins,
            COUNT(*) FILTER (WHERE pr.race_rank <= 3) AS podiums,
            COUNT(*) FILTER (WHERE pr.top3_exact) AS perfect_races
     FROM tournament_users u
     LEFT JOIN per_race pr ON pr.user_id = u.id
     GROUP BY u.id, u.name
     ORDER BY total_points DESC, u.name ASC
     LIMIT 200`,
  );

  return rows.map((r, i) => ({
    userId: r.user_id,
    name: r.name,
    totalPoints: Number(r.total_points),
    wins: Number(r.wins),
    podiums: Number(r.podiums),
    perfectRaces: Number(r.perfect_races),
    position: i + 1,
  }));
}

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const user = await getUser(userId);
  if (!user) return null;

  const board = await getLeaderboard('global');
  const me = board.find((b) => b.userId === userId);

  const { rows: history } = await pool.query<{
    season: number;
    round: number;
    points: number;
    race_position: string | null;
  }>(
    `WITH per_race AS (
       SELECT rs.user_id, rs.season, rs.round, rs.points,
              RANK() OVER (PARTITION BY rs.season, rs.round ORDER BY rs.points DESC) AS race_rank
       FROM race_scores rs
     )
     SELECT season, round, points,
            (SELECT race_rank FROM per_race WHERE user_id = $1 AND season = pr.season AND round = pr.round) AS race_position
     FROM per_race pr
     WHERE pr.user_id = $1
     ORDER BY pr.season DESC, pr.round DESC
     LIMIT 24`,
    [userId],
  );

  // Hidratamos nombres de carrera con cache de schedule
  const enriched = await Promise.all(
    history.map(async (h) => {
      const race = await getRaceByRound(h.season, h.round).catch(() => null);
      return {
        season: h.season,
        round: h.round,
        raceName: race?.name ?? `Ronda ${h.round}`,
        points: h.points,
        position: h.race_position ? Number(h.race_position) : null,
      };
    }),
  );

  return {
    user,
    totalPoints: me?.totalPoints ?? 0,
    position: me?.position ?? 0,
    wins: me?.wins ?? 0,
    podiums: me?.podiums ?? 0,
    perfectRaces: me?.perfectRaces ?? 0,
    history: enriched,
  };
}

// ---------- helpers ----------

function httpError(status: number, message: string): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}
