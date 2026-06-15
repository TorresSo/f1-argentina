import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pool } from '../config/database';
import { logger } from '../config/logger';

async function main() {
  const sql = readFileSync(resolve(__dirname, '..', '..', 'db', 'init.sql'), 'utf8');
  await pool.query(sql);
  logger.info('✅ DB inicializada');
  await pool.end();
}

main().catch((err) => {
  logger.error({ err }, 'init-db falló');
  process.exit(1);
});
