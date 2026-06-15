import cron from 'node-cron';
import { env } from '../config/env';
import { logger } from '../config/logger';
import { pool } from '../config/database';
import { invalidate } from '../utils/cache';
import {
  getDriverStandings,
  getConstructorStandings,
  getNextRace,
  getSeasonSchedule,
} from '../services/ergast.service';
import { scoreRace } from '../services/tournament.service';
import { broadcast } from '../services/notifications.service';

let lastLeader: string | null = null;
let lastNotifiedSession: string | null = null;

/**
 * Polling de standings: invalida caché y refetch.
 * Si cambia el líder, dispara notificación push.
 */
async function syncStandings() {
  invalidate('ergast:drivers');
  invalidate('ergast:constructors');
  try {
    const drivers = await getDriverStandings('current');
    const leader = drivers[0];
    if (leader && lastLeader && leader.driver.id !== lastLeader) {
      await broadcast(
        '🔥 Nuevo líder del campeonato',
        `${leader.driver.firstName} ${leader.driver.lastName} ahora lidera con ${leader.points} pts`,
        { type: 'leader-change', driverId: leader.driver.id },
      );
    }
    if (leader) lastLeader = leader.driver.id;

    await getConstructorStandings('current');
    logger.debug('standings sync ok');
  } catch (err) {
    logger.warn({ err }, 'sync standings falló');
  }
}

/**
 * Polling de "vivo": revisa si alguna sesión empieza en los próximos 60s
 * y notifica una sola vez por sesión.
 */
async function checkSessionStart() {
  try {
    const next = await getNextRace();
    if (!next) return;

    const now = Date.now();
    for (const s of next.sessions) {
      const startMs = new Date(s.startsAt.iso).getTime();
      const diff = startMs - now;
      if (diff >= 0 && diff <= 60_000) {
        const key = `${next.season}-${next.round}-${s.key}`;
        if (lastNotifiedSession === key) continue;
        lastNotifiedSession = key;
        await broadcast(
          `🏁 Arranca ${s.label}`,
          `${next.name} · ${next.circuit.name}`,
          { type: 'session-start', round: next.round, session: s.key },
        );
      }
    }
  } catch (err) {
    logger.warn({ err }, 'check session start falló');
  }
}

/**
 * Detecta carreras finalizadas que todavía no fueron puntuadas
 * y dispara el scoring del prode. Idempotente vía tabla scored_races.
 */
async function scoreFinishedRaces() {
  try {
    const races = await getSeasonSchedule('current');
    const now = Date.now();

    // Ventana razonable: carreras que terminaron hace <= 6h pero >= 1h
    // (1h para esperar que Ergast actualice resultados oficiales).
    const candidates = races.filter((r) => {
      const start = new Date(r.raceStartsAt.iso).getTime();
      const elapsed = now - start;
      return elapsed > 60 * 60 * 1000 && elapsed < 6 * 60 * 60 * 1000;
    });

    for (const race of candidates) {
      const { rowCount } = await pool.query(
        `SELECT 1 FROM scored_races WHERE season = $1 AND round = $2`,
        [race.season, race.round],
      );
      if (rowCount && rowCount > 0) continue;

      const result = await scoreRace(race.season, race.round);
      if (result.scored === 0) continue;

      await pool.query(
        `INSERT INTO scored_races (season, round) VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [race.season, race.round],
      );

      await broadcast(
        '🏆 Resultados del Prode',
        `${race.name} ya está puntuada — entrá a ver tu posición`,
        { type: 'tournament-scored', round: race.round },
      );
    }
  } catch (err) {
    logger.warn({ err }, 'score finished races falló');
  }
}

export function startJobs() {
  cron.schedule(env.POLL_STANDINGS_CRON, syncStandings);
  cron.schedule(env.POLL_LIVE_CRON, checkSessionStart);
  // Scoring del prode: cada 10 min después de carrera.
  cron.schedule('*/10 * * * *', scoreFinishedRaces);
  logger.info('⏰ jobs programados (standings · sessions · scoring)');
}
