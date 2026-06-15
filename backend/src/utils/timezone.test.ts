import { ergastDateTimeToArg, toArgentina } from './timezone';

/**
 * Hagamos garantía contractual: TODA fecha que sale del backend está convertida
 * a GMT-3 Argentina. Cualquier regresión acá rompe la promesa central del producto.
 */

describe('timezone utility', () => {
  it('toArgentina convierte UTC al offset -03:00', () => {
    // 13:00 UTC un domingo → 10:00 hora Argentina
    const out = toArgentina('2026-09-06T13:00:00Z');
    expect(out.iso).toBe('2026-09-06T13:00:00.000Z');
    expect(out.time).toBe('10:00');
    expect(out.date).toBe('2026-09-06');
    expect(out.argISO).toMatch(/-03:00$/);
  });

  it('toArgentina maneja cambios de día (UTC vs ART)', () => {
    // 02:00 UTC del lunes = 23:00 del domingo en Argentina
    const out = toArgentina('2026-09-07T02:00:00Z');
    expect(out.date).toBe('2026-09-06');
    expect(out.time).toBe('23:00');
  });

  it('toArgentina respeta DST=ninguno (Argentina no aplica horario de verano)', () => {
    const summer = toArgentina('2026-01-15T13:00:00Z');
    const winter = toArgentina('2026-07-15T13:00:00Z');
    expect(summer.time).toBe('10:00');
    expect(winter.time).toBe('10:00');
  });

  it('ergastDateTimeToArg combina date + time correctamente', () => {
    const out = ergastDateTimeToArg('2026-09-06', '13:00:00Z');
    expect(out).not.toBeNull();
    expect(out!.time).toBe('10:00');
  });

  it('ergastDateTimeToArg devuelve null si no hay fecha', () => {
    expect(ergastDateTimeToArg(undefined, '13:00:00Z')).toBeNull();
  });

  it('ergastDateTimeToArg agrega Z si Ergast manda tiempo sin sufijo', () => {
    const out = ergastDateTimeToArg('2026-09-06', '13:00:00');
    expect(out!.time).toBe('10:00');
  });

  it('toArgentina lanza con fechas inválidas — no devuelve NaN silencioso', () => {
    expect(() => toArgentina('not-a-date')).toThrow();
  });
});
