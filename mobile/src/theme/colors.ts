/**
 * Paleta F1 Argentina — premium dark.
 * Rojo Ferrari sobre negro carbono, acentos en blanco brillante.
 */
export const colors = {
  // Backgrounds
  bg: '#0A0A0B',           // negro carbono
  surface: '#121214',
  surfaceElevated: '#1A1A1D',
  surfaceGlass: 'rgba(28, 28, 32, 0.65)',

  // Acentos
  red: '#E10600',          // Ferrari red
  redDeep: '#A30400',
  redGlow: 'rgba(225, 6, 0, 0.35)',

  // Texto
  text: '#F8F8F8',
  textMuted: '#A0A0A6',
  textSubtle: '#6E6E76',

  // Borders / dividers
  border: 'rgba(255, 255, 255, 0.06)',
  borderStrong: 'rgba(255, 255, 255, 0.12)',

  // Estado
  live: '#FF2D2D',
  success: '#16C784',
  warning: '#FFB020',

  // Gradientes
  gradients: {
    hero: ['#1A0507', '#0A0A0B'] as const,
    redCard: ['#E10600', '#7A0300'] as const,
    glass: ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] as const,
    podium1: ['#FFD36B', '#A77A1B'] as const,
    podium2: ['#D4D4DC', '#7D7D85'] as const,
    podium3: ['#D49060', '#8B5A2B'] as const,
  },
} as const;

export type Colors = typeof colors;
