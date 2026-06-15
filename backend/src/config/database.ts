import { Pool } from 'pg';
import { env } from './env';
import * as path from 'path';
import * as fs from 'fs';

const isFakeDB = env.DATABASE_URL.includes('fake');

interface PoolLike {
  query: (text: string, params?: any[]) => Promise<{ rows: any[]; rowCount?: number }>;
  on: (event: string, cb: (...args: any[]) => void) => void;
}

interface ClientLike {
  query: (text: string, params?: any[]) => Promise<{ rows: any[]; rowCount?: number }>;
  release: () => void;
}

let pool: PoolLike;
let withTx: <T>(fn: (client: ClientLike) => Promise<T>) => Promise<T>;

if (isFakeDB) {
  // PGlite: PostgreSQL embebido, sin servidor externo
  const { PGlite } = require('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
  const dataDir = path.join(__dirname, '../../data/pglite');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  const lite = new PGlite(dataDir);

  const ready = (async () => {
    await lite.waitReady;
    const initSql = fs.readFileSync(path.join(__dirname, '../../db/init.sql'), 'utf-8');
    await lite.exec(initSql);
    console.log('[pglite] base de datos local inicializada');
  })();

  pool = {
    query: async (text: string, params?: any[]) => {
      await ready;
      const res = await lite.query(text, params);
      return { rows: res.rows as any[], rowCount: res.rows.length };
    },
    on: () => {},
  };

  withTx = async <T>(fn: (client: ClientLike) => Promise<T>): Promise<T> => {
    await ready;
    await lite.query('BEGIN');
    const fakeClient: ClientLike = {
      query: async (text: string, params?: any[]) => {
        const res = await lite.query(text, params);
        return { rows: res.rows as any[], rowCount: res.rows.length };
      },
      release: () => {},
    };
    try {
      const result = await fn(fakeClient);
      await lite.query('COMMIT');
      return result;
    } catch (err) {
      await lite.query('ROLLBACK');
      throw err;
    }
  };

  console.log('[db] modo PGlite (embedded) — datos en backend/data/pglite/');
} else {
  const pgPool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
  });

  pgPool.on('error', (err) => {
    console.error('[pg] unexpected error on idle client', err);
  });

  pool = pgPool;

  withTx = async <T>(fn: (client: ClientLike) => Promise<T>): Promise<T> => {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  };
}

export { pool, withTx };
