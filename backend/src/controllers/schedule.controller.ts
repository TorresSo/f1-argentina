import type { RequestHandler } from 'express';
import { getNextRace, getSeasonSchedule } from '../services/ergast.service';

export const getSchedule: RequestHandler = async (req, res, next) => {
  try {
    const season = req.query.season ? Number(req.query.season) : ('current' as const);
    const races = await getSeasonSchedule(season);
    res.json({ count: races.length, races });
  } catch (err) {
    next(err);
  }
};

export const getNext: RequestHandler = async (_req, res, next) => {
  try {
    const race = await getNextRace();
    if (!race) {
      res.status(404).json({ error: { message: 'No hay más carreras en la temporada' } });
      return;
    }
    res.json({ race });
  } catch (err) {
    next(err);
  }
};
