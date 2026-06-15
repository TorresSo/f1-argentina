import type { RequestHandler } from 'express';
import {
  getConstructorStandings,
  getDriverStandings,
} from '../services/ergast.service';

export const getDrivers: RequestHandler = async (req, res, next) => {
  try {
    const season = req.query.season ? Number(req.query.season) : ('current' as const);
    const standings = await getDriverStandings(season);
    res.json({ count: standings.length, standings });
  } catch (err) {
    next(err);
  }
};

export const getConstructors: RequestHandler = async (req, res, next) => {
  try {
    const season = req.query.season ? Number(req.query.season) : ('current' as const);
    const standings = await getConstructorStandings(season);
    res.json({ count: standings.length, standings });
  } catch (err) {
    next(err);
  }
};
