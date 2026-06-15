import { scorePrediction } from './scoring.service';

/**
 * El algoritmo de puntuación es la única lógica de negocio donde un bug
 * silencioso afectaría a todos los usuarios al mismo tiempo. Cobertura
 * exhaustiva aquí > tests en otros lugares.
 */

const DRIVERS = [
  'piastri', 'norris', 'verstappen', 'leclerc', 'russell',
  'hamilton', 'sainz', 'alonso', 'gasly', 'ocon',
  'albon', 'tsunoda', 'stroll', 'hulkenberg', 'bottas',
];

describe('scoring.service', () => {
  describe('regla: +10 puesto exacto', () => {
    it('suma 10 por cada piloto que matchee posición y nada más', () => {
      const prediction = DRIVERS.slice(0, 10);
      const actual = DRIVERS.slice(0, 10);
      const r = scorePrediction(prediction, actual);

      // 10 exactos = 100 + 20 (ganador) + 30 (podio) + 50 (top3 exacto) = 200
      expect(r.exactPositions).toBe(10);
      expect(r.total).toBe(200);
    });

    it('si todo está al revés en lugar de exacto, los 10 entran como in-top10', () => {
      const prediction = DRIVERS.slice(0, 10);
      const actual = [...DRIVERS.slice(0, 10)].reverse();
      const r = scorePrediction(prediction, actual);

      expect(r.exactPositions).toBe(0);
      expect(r.inTop10).toBe(10);
      // 10 × 3 = 30. Sin bonus de ganador ni podio.
      expect(r.total).toBe(30);
      expect(r.winnerCorrect).toBe(false);
      expect(r.podiumCorrect).toBe(false);
    });
  });

  describe('regla: +3 en top 10 pero mal puesto', () => {
    it('un piloto fuera de los 10 no suma nada aunque sea conocido', () => {
      const prediction = [DRIVERS[10], ...DRIVERS.slice(1, 10)];
      const actual = DRIVERS.slice(0, 10);
      const r = scorePrediction(prediction, actual);

      // 9 exactos (1°…9°) + 0 por DRIVERS[10] fuera del top 10 real
      expect(r.exactPositions).toBe(9);
      expect(r.inTop10).toBe(0);
    });
  });

  describe('regla: +20 ganador correcto', () => {
    it('solo suma cuando coincide la P1', () => {
      const actual = DRIVERS.slice(0, 10);
      const winner = scorePrediction(actual, actual);
      expect(winner.winnerCorrect).toBe(true);

      // mismo P1, diferente resto: igual debería marcar winnerCorrect
      const swapped = [actual[0], ...actual.slice(2, 11)];
      const r = scorePrediction(swapped, actual);
      expect(r.winnerCorrect).toBe(true);
    });

    it('no suma si el predicho no fue ganador', () => {
      const actual = DRIVERS.slice(0, 10);
      const wrong = [DRIVERS[1], DRIVERS[0], ...actual.slice(2)];
      const r = scorePrediction(wrong, actual);
      expect(r.winnerCorrect).toBe(false);
    });
  });

  describe('regla: +30 podio completo (3 pilotos en cualquier orden dentro del top 3)', () => {
    it('cuenta cuando los 3 pilotos del podio están en mis 3 primeros aunque revoltijo', () => {
      const actual = DRIVERS.slice(0, 10); // piastri, norris, verstappen, ...
      // mi top3: verstappen, piastri, norris (mismos 3 distinto orden)
      const prediction = ['verstappen', 'piastri', 'norris', ...DRIVERS.slice(3, 10)];
      const r = scorePrediction(prediction, actual);
      expect(r.podiumCorrect).toBe(true);
      expect(r.top3Exact).toBe(false);
    });

    it('NO cuenta si solo 2 de 3 pilotos del podio están en mi top 3', () => {
      const actual = DRIVERS.slice(0, 10);
      const prediction = ['piastri', 'norris', 'leclerc', ...DRIVERS.slice(3, 10)];
      const r = scorePrediction(prediction, actual);
      expect(r.podiumCorrect).toBe(false);
    });
  });

  describe('regla: +50 top 3 exacto', () => {
    it('aplica solo si las 3 posiciones del podio coinciden exactamente', () => {
      const actual = DRIVERS.slice(0, 10);
      const exact = scorePrediction(actual, actual);
      expect(exact.top3Exact).toBe(true);

      const reordered = ['norris', 'piastri', 'verstappen', ...DRIVERS.slice(3, 10)];
      const r = scorePrediction(reordered, actual);
      expect(r.top3Exact).toBe(false);
      expect(r.podiumCorrect).toBe(true);
    });
  });

  describe('acumulación de bonus', () => {
    it('top 3 exacto suma todo: 30 pos + 20 ganador + 30 podio + 50 top3 + resto', () => {
      const actual = DRIVERS.slice(0, 10);
      // solo top 3 exacto, resto cambiado
      const prediction = [
        ...actual.slice(0, 3),
        ...DRIVERS.slice(10, 15),
        ...actual.slice(8, 10),
      ];
      const r = scorePrediction(prediction, actual);

      // exact: 3 (top 3) + 2 (posiciones 9 y 10 fueron preservadas) = 5
      // pero ojo: posiciones 4..8 de la predicción son DRIVERS[10..14] que NO están en actual.slice(0,10)
      // entonces inTop10 = 0 para esos
      // total = 5*10 + 20 + 30 + 50 = 150
      expect(r.exactPositions).toBe(5);
      expect(r.winnerCorrect).toBe(true);
      expect(r.podiumCorrect).toBe(true);
      expect(r.top3Exact).toBe(true);
      expect(r.total).toBe(150);
    });
  });

  describe('edge cases', () => {
    it('predicción vacía da 0', () => {
      const r = scorePrediction([], DRIVERS.slice(0, 10));
      expect(r.total).toBe(0);
      expect(r.exactPositions).toBe(0);
    });

    it('resultados vacíos da 0', () => {
      const r = scorePrediction(DRIVERS.slice(0, 10), []);
      expect(r.total).toBe(0);
    });

    it('matching es case-sensitive — el caller debe normalizar', () => {
      // Asegura que el contrato del scoring es estricto. La normalización vive en
      // tournament.service para que el test del scoring sea predecible.
      const r = scorePrediction(['PIASTRI'], ['piastri']);
      expect(r.exactPositions).toBe(0);
    });

    it('un solo piloto correcto en P1 da +10 +20 (ganador) y nada más', () => {
      const r = scorePrediction(['piastri', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X'], [
        'piastri', 'norris', 'verstappen', 'leclerc', 'russell',
        'hamilton', 'sainz', 'alonso', 'gasly', 'ocon',
      ]);
      expect(r.exactPositions).toBe(1);
      expect(r.winnerCorrect).toBe(true);
      expect(r.total).toBe(30);
    });
  });
});
