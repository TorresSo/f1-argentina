import type { RequestHandler } from 'express';
import { z } from 'zod';
import type { AuthRequest } from '../middleware/auth';
import {
  getLeaderboard,
  getNextPrediction,
  getPrediction,
  getUser,
  getUserProfile,
  upsertPrediction,
} from '../services/tournament.service';

const predictionSchema = z.object({
  top10: z.array(z.string().min(1)).length(10),
});

export const getMe: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const user = await getUser(req.userId!);
    if (!user) {
      res.status(404).json({ error: { message: 'Usuario no encontrado' } });
      return;
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
};

export const getNextPredictionCtl: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const data = await getNextPrediction(req.userId!);
    if (!data) {
      res.status(404).json({ error: { message: 'No hay próxima carrera' } });
      return;
    }
    res.json(data);
  } catch (err) {
    next(err);
  }
};

export const putPrediction: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const round = Number(req.params.round);
    const season = req.query.season ? Number(req.query.season) : new Date().getUTCFullYear();
    const { top10 } = predictionSchema.parse(req.body);

    const prediction = await upsertPrediction(req.userId!, season, round, top10);
    res.status(200).json({ prediction });
  } catch (err) {
    next(err);
  }
};

export const getPredictionCtl: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const round = Number(req.params.round);
    const season = req.query.season ? Number(req.query.season) : new Date().getUTCFullYear();
    const prediction = await getPrediction(req.userId!, season, round);
    if (!prediction) {
      res.status(404).json({ error: { message: 'Sin pronóstico para esta carrera' } });
      return;
    }
    res.json({ prediction });
  } catch (err) {
    next(err);
  }
};

export const getLeaderboardCtl: RequestHandler = async (req, res, next) => {
  try {
    const scope = (req.query.scope as 'global' | 'weekly' | 'annual') ?? 'global';
    const board = await getLeaderboard(scope);
    res.json({ scope, count: board.length, entries: board });
  } catch (err) {
    next(err);
  }
};

export const getProfileCtl: RequestHandler = async (req: AuthRequest, res, next) => {
  try {
    const profile = await getUserProfile(req.userId!);
    if (!profile) {
      res.status(404).json({ error: { message: 'Usuario no encontrado' } });
      return;
    }
    res.json({ profile });
  } catch (err) {
    next(err);
  }
};
