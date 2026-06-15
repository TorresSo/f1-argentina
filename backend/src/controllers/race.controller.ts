import type { RequestHandler } from 'express';
import {
  getQualifyingResults,
  getRaceByRound,
  getRaceResults,
} from '../services/ergast.service';
import { getWeatherAt } from '../services/weather.service';

export const getRace: RequestHandler = async (req, res, next) => {
  try {
    const round = Number(req.params.round);
    const season = req.query.season ? Number(req.query.season) : ('current' as const);
    if (Number.isNaN(round)) {
      res.status(400).json({ error: { message: 'round inválido' } });
      return;
    }

    const race = await getRaceByRound(season, round);
    if (!race) {
      res.status(404).json({ error: { message: 'Carrera no encontrada' } });
      return;
    }

    const weather =
      race.circuit.lat && race.circuit.lng
        ? await getWeatherAt(race.circuit.lat, race.circuit.lng).catch(() => null)
        : null;

    res.json({ race, weather });
  } catch (err) {
    next(err);
  }
};

export const getResults: RequestHandler = async (req, res, next) => {
  try {
    const round = Number(req.params.round);
    const season = req.query.season ? Number(req.query.season) : ('current' as const);
    const session = String(req.query.session ?? 'race');

    if (Number.isNaN(round)) {
      res.status(400).json({ error: { message: 'round inválido' } });
      return;
    }

    const results =
      session === 'qualifying'
        ? await getQualifyingResults(season, round)
        : await getRaceResults(season, round);

    res.json({ session, count: results.length, results });
  } catch (err) {
    next(err);
  }
};
