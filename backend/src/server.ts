import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { logger } from './config/logger';
import { requestId } from './middleware/request-id';
import {
  createUserLimiter,
  globalLimiter,
  tournamentReadLimiter,
  tournamentWriteLimiter,
} from './middleware/rate-limits';
import { errorHandler } from './middleware/error-handler';
import * as schedule from './controllers/schedule.controller';
import * as standings from './controllers/standings.controller';
import * as race from './controllers/race.controller';
import * as push from './controllers/push.controller';
import * as auth from './controllers/auth.controller';
import * as tournament from './controllers/tournament.controller';
import { requireAuth, AuthRequest } from './middleware/auth';

export function buildServer() {
  const app = express();

  // Detrás de proxy (Fly.io / Render) la IP real viene en X-Forwarded-For.
  // Sin esto, todo el rate limiting se aplica a la IP del proxy y se anula.
  app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false })); // somos API, no servimos HTML
  app.use(cors());
  app.use(express.json({ limit: '256kb' }));
  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      customProps: (req) => ({ reqId: (req as any).id }),
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
      autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
    }),
  );

  // Limiter global (health exento via skip)
  app.use(globalLimiter);

  // ----- públicos -----
  app.get('/api/v1/health', (_req, res) =>
    res.json({ ok: true, ts: new Date().toISOString() }),
  );
  app.get('/api/v1/schedule', schedule.getSchedule);
  app.get('/api/v1/schedule/next', schedule.getNext);
  app.get('/api/v1/standings/drivers', standings.getDrivers);
  app.get('/api/v1/standings/constructors', standings.getConstructors);
  app.get('/api/v1/race/:round', race.getRace);
  app.get('/api/v1/race/:round/results', race.getResults);
  app.post('/api/v1/push/register', push.register);

  // ----- auth -----
  app.post('/api/v1/auth/register', createUserLimiter, auth.handleRegister);
  app.post('/api/v1/auth/login', auth.handleLogin);

  // ----- torneo (público: leaderboard) -----
  app.get('/api/v1/tournament/leaderboard', tournamentReadLimiter, tournament.getLeaderboardCtl);

  // ----- torneo (autenticado) -----
  app.get('/api/v1/tournament/me', requireAuth, tournamentReadLimiter, tournament.getMe);
  app.get(
    '/api/v1/tournament/me/next-prediction',
    requireAuth,
    tournamentReadLimiter,
    tournament.getNextPredictionCtl,
  );
  app.get(
    '/api/v1/tournament/me/predictions/:round',
    requireAuth,
    tournamentReadLimiter,
    tournament.getPredictionCtl,
  );
  app.put(
    '/api/v1/tournament/me/predictions/:round',
    requireAuth,
    tournamentWriteLimiter,
    tournament.putPrediction,
  );
  app.get(
    '/api/v1/tournament/me/profile',
    requireAuth,
    tournamentReadLimiter,
    tournament.getProfileCtl,
  );

  // 404
  app.use((_req, res) => res.status(404).json({ error: { message: 'Not found' } }));
  app.use(errorHandler);

  return app;
}
