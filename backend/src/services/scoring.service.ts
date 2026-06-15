/**
 * Algoritmo de puntuación del Torneo F1 Argentina.
 *
 * Reglas (fijadas en el spec del producto):
 *  - Puesto exacto:                              +10 por posición
 *  - Piloto dentro del Top 10 pero en mal puesto: +3  por piloto
 *  - Ganador correcto (extra):                   +20
 *  - Podio completo (3 pilotos del podio en mi top 3, cualquier orden): +30
 *  - Top 3 exacto:                               +50
 *
 * Los bonos se acumulan: un top-3 exacto suma todos.
 */

export interface ScoreBreakdown {
  total: number;
  exactPositions: number;
  inTop10: number;
  winnerCorrect: boolean;
  podiumCorrect: boolean;
  top3Exact: boolean;
}

export function scorePrediction(prediction: string[], actualTop10: string[]): ScoreBreakdown {
  let total = 0;
  let exactPositions = 0;
  let inTop10 = 0;

  const actualSet = new Set(actualTop10);
  const len = Math.min(prediction.length, actualTop10.length, 10);

  for (let i = 0; i < len; i++) {
    const pick = prediction[i];
    if (!pick) continue;

    if (actualTop10[i] === pick) {
      total += 10;
      exactPositions += 1;
    } else if (actualSet.has(pick)) {
      total += 3;
      inTop10 += 1;
    }
  }

  const winnerCorrect = prediction[0] === actualTop10[0];
  if (winnerCorrect) total += 20;

  const actualPodium = actualTop10.slice(0, 3);
  const predictedPodiumSet = new Set(prediction.slice(0, 3));
  const podiumCorrect = actualPodium.every((d) => predictedPodiumSet.has(d));
  if (podiumCorrect) total += 30;

  const top3Exact =
    prediction[0] === actualPodium[0] &&
    prediction[1] === actualPodium[1] &&
    prediction[2] === actualPodium[2];
  if (top3Exact) total += 50;

  return { total, exactPositions, inTop10, winnerCorrect, podiumCorrect, top3Exact };
}
