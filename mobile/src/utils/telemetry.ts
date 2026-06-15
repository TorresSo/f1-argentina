/**
 * Punto único para enchufar Sentry / Bugsnag / Crashlytics más adelante.
 * Por ahora hace log y nada más. Mantenemos la interfaz estable para no tocar
 * la app cuando se integre el SDK real.
 */

export interface TelemetryContext {
  componentStack?: string;
  [key: string]: unknown;
}

export function reportError(error: unknown, context: TelemetryContext = {}) {
  if (__DEV__) {
    console.error('[telemetry] error', error, context);
  }
  // TODO: Sentry.captureException(error, { contexts: { extra: context } });
}

export function reportEvent(name: string, payload: Record<string, unknown> = {}) {
  if (__DEV__) {
    console.log('[telemetry] event', name, payload);
  }
  // TODO: analytics.track(name, payload);
}

export function setUser(user: { id: string; name: string } | null) {
  if (__DEV__) {
    console.log('[telemetry] setUser', user?.id);
  }
  // TODO: Sentry.setUser(user ? { id: user.id, username: user.name } : null);
}
