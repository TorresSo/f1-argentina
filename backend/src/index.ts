import { buildServer } from './server';
import { env } from './config/env';
import { logger } from './config/logger';
import { startJobs } from './jobs/scheduler';

const app = buildServer();

app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, '🏁 F1 Argentina API up');
  startJobs();
});

process.on('unhandledRejection', (err) => logger.error({ err }, 'unhandledRejection'));
process.on('uncaughtException', (err) => logger.fatal({ err }, 'uncaughtException'));
