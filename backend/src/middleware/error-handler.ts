import type { ErrorRequestHandler } from 'express';
import { logger } from '../config/logger';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status = err.status ?? err.response?.status ?? 500;
  logger.error({ err, status }, 'request failed');
  res.status(status >= 400 && status < 600 ? status : 500).json({
    error: {
      message: err.message ?? 'Unexpected error',
      code: err.code ?? 'INTERNAL',
    },
  });
};
