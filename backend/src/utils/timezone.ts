import { formatInTimeZone, toZonedTime } from 'date-fns-tz';
import { ARGENTINA_TZ } from '../config/env';

/**
 * Convierte un timestamp UTC (ISO o Date) a horario Argentina y devuelve
 * un objeto con las piezas que la UI necesita sin volver a parsear.
 */
export function toArgentina(utc: string | Date) {
  const date = typeof utc === 'string' ? new Date(utc) : utc;
  if (Number.isNaN(date.getTime())) {
    throw new Error(`timezone.toArgentina: fecha inválida (${String(utc)})`);
  }

  return {
    iso: date.toISOString(),                              // UTC original
    argISO: formatInTimeZone(date, ARGENTINA_TZ, "yyyy-MM-dd'T'HH:mm:ssXXX"),
    date: formatInTimeZone(date, ARGENTINA_TZ, 'yyyy-MM-dd'),
    time: formatInTimeZone(date, ARGENTINA_TZ, 'HH:mm'),
    dayLabel: formatInTimeZone(date, ARGENTINA_TZ, 'EEEE'),    // viernes, sábado...
    fullLabel: formatInTimeZone(date, ARGENTINA_TZ, "EEEE d 'de' MMMM, HH:mm"),
  };
}

/**
 * Combina date + time de Ergast (ambos UTC: "2025-09-07" + "13:00:00Z")
 * en un Date y luego pasa por toArgentina.
 */
export function ergastDateTimeToArg(dateStr?: string, timeStr?: string) {
  if (!dateStr) return null;
  const safeTime = timeStr ?? '00:00:00Z';
  const iso = `${dateStr}T${safeTime.endsWith('Z') ? safeTime : `${safeTime}Z`}`;
  return toArgentina(iso);
}

export function nowInArgentina() {
  return toZonedTime(new Date(), ARGENTINA_TZ);
}
