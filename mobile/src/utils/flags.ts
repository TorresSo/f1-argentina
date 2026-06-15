/**
 * Convierte ISO-2 a emoji bandera regional.
 * "AR" → "🇦🇷". Funciona en RN moderno; algunos devices viejos no renderizan.
 */
export function isoToFlag(iso?: string): string {
  if (!iso || iso.length !== 2 || iso === 'UN') return '🏳️';
  const codePoints = iso
    .toUpperCase()
    .split('')
    .map((c) => 127397 + c.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
