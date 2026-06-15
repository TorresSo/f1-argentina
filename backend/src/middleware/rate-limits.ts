import rateLimit from 'express-rate-limit';

/**
 * Política de rate limiting por anillos:
 *  - global: 120 req/min — generoso, atrapa abuso obvio
 *  - tournament writes: 10 req/min — los PUT de predicciones no necesitan más
 *  - tournament reads:  60 req/min
 *  - createUser:        5  req/min — alta de cuentas spam-friendly si no se ata
 *  - health: sin límite
 */

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/api/v1/health',
});

export const tournamentReadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:tournament-read`,
});

export const tournamentWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:tournament-write`,
});

export const createUserLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,   // 1h
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:tournament-create-user`,
  message: { error: { message: 'Demasiados usuarios creados desde esta IP. Probá en una hora.' } },
});
