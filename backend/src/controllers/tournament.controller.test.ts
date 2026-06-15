import request from 'supertest';

// Mockeamos el service entero para no necesitar Postgres ni Ergast.
jest.mock('../services/tournament.service', () => ({
  createUser: jest.fn(async (id: string, name: string) => ({
    id,
    name,
    createdAt: new Date().toISOString(),
  })),
  getUser: jest.fn(async (id: string) => ({ id, name: 'Tano', createdAt: '2026-06-01T00:00:00Z' })),
  getNextPrediction: jest.fn(async () => ({
    race: { round: 14 },
    prediction: { userId: '', season: 2026, round: 14, top10: [], submittedAt: '', locksAt: '', locked: false },
  })),
  upsertPrediction: jest.fn(async (_u, _s, round, top10) => ({
    userId: 'x',
    season: 2026,
    round,
    top10,
    submittedAt: new Date().toISOString(),
    locksAt: '2099-01-01T00:00:00Z',
    locked: false,
  })),
  getPrediction: jest.fn(),
  getLeaderboard: jest.fn(async () => []),
  getUserProfile: jest.fn(async () => null),
}));

import { buildServer } from '../server';

const app = buildServer();

const UID = '00000000-0000-4000-8000-000000000000';

describe('tournament HTTP API', () => {
  it('POST /tournament/users con UUID válido crea usuario', async () => {
    const res = await request(app)
      .post('/api/v1/tournament/users')
      .send({ id: UID, name: 'Tano' });

    expect(res.status).toBe(201);
    expect(res.body.user.id).toBe(UID);
    expect(res.body.user.name).toBe('Tano');
  });

  it('POST /tournament/users con nombre vacío devuelve 500/4xx — zod', async () => {
    const res = await request(app)
      .post('/api/v1/tournament/users')
      .send({ id: UID, name: '' });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('POST /tournament/users con ID no-UUID rechaza', async () => {
    const res = await request(app)
      .post('/api/v1/tournament/users')
      .send({ id: 'not-a-uuid', name: 'Tano' });
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('PUT predicción requiere exactamente 10 pilotos', async () => {
    const res = await request(app)
      .put(`/api/v1/tournament/users/${UID}/predictions/14`)
      .send({ top10: ['piastri', 'norris'] }); // solo 2

    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('PUT predicción con 10 pilotos válidos guarda', async () => {
    const res = await request(app)
      .put(`/api/v1/tournament/users/${UID}/predictions/14`)
      .send({
        top10: [
          'piastri', 'norris', 'verstappen', 'leclerc', 'russell',
          'hamilton', 'sainz', 'alonso', 'gasly', 'ocon',
        ],
      });
    expect(res.status).toBe(200);
    expect(res.body.prediction.round).toBe(14);
  });

  it('GET /health responde y se exime del rate limit', async () => {
    for (let i = 0; i < 30; i++) {
      // no debería pegar 429 nunca
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
    }
  });

  it('cada response trae X-Request-Id', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-request-id']).toBeDefined();
    expect(res.headers['x-request-id'].length).toBeGreaterThan(6);
  });
});
