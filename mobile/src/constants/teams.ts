/**
 * Colores oficiales aproximados de los equipos para fondos / acentos.
 * Si Ergast cambia el constructorId, mantener este mapeo sincronizado.
 */
export const TEAM_COLORS: Record<string, string> = {
  red_bull: '#1E3A8A',
  mclaren: '#FF8000',
  ferrari: '#DC0000',
  mercedes: '#00D2BE',
  aston_martin: '#006F62',
  alpine: '#0090FF',
  williams: '#005AFF',
  rb: '#2B4562',
  sauber: '#52E252',
  haas: '#B6BABD',
};

export function teamColor(id?: string, fallback = '#444'): string {
  if (!id) return fallback;
  return TEAM_COLORS[id] ?? fallback;
}
