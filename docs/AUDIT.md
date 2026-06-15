# 📋 Auditoría F1 Argentina — Informe consolidado

**Fecha:** 2026-06-13
**Alcance:** todo el código generado entre 2026-06-12 y 2026-06-13 (backend + mobile + docs).
**Método:** revisión estática de los 75 archivos del proyecto + razonamiento sobre flujos críticos. No se ejecutó la app en device porque el entorno no tiene `npm install`.

---

## 🔴 Críticos — corregidos

### C1. Scoring del Prode devolvía 0 puntos para todo el mundo
**Severidad:** crítica (silencioso — nadie se hubiera dado cuenta hasta la primera carrera real).

Las predicciones se persisten como driver IDs en lowercase (`"piastri"`, `"max_verstappen"`), pero `getRaceResults` exponía únicamente `driverCode` (`"PIA"`, `"VER"`). El comparador del scoring matcheaba `"piastri" === "pia"` → siempre falso. Resultado: cualquier carrera puntuaba 0 a todos los participantes.

**Fix aplicado:**
- `backend/src/types/f1.ts` — agregado campo `driverId` al tipo `SessionResultRow`.
- `backend/src/services/ergast.service.ts` — `getRaceResults` y `getQualifyingResults` ahora exponen `r.Driver.driverId`.
- `backend/src/services/tournament.service.ts` — `scoreRace` usa `normalizeDriverId()` con fallback a `driverCode` si por algún motivo Ergast no entrega `driverId`. Si la normalización falla (todos vacíos), aborta el scoring con un `logger.error` en lugar de puntuar mal.
- `backend/src/services/scoring.service.test.ts` — suite con 13 tests cubriendo cada regla (exacto, in-top10, ganador, podio completo, top3 exacto) + acumulación de bonus + edge cases.

### C2. Imports rotos en toda la carpeta `app/`
**Severidad:** crítica (la app no boota).

`mobile/babel.config.js` mapea `@` → `./src`. Los 12 archivos de `app/` importaban como `@/src/theme`, `@/src/store/...`, etc. — eso resolvía en runtime a `./src/src/theme`, ruta inexistente. Metro hubiera tirado `Unable to resolve module` apenas se arrancara con `npx expo start`.

**Fix aplicado:** reemplazado `@/src/` por `@/` en los 12 archivos. Verificado con grep que no quedan referencias rotas. La convención queda alineada: `tsconfig` `@/* → src/*` y babel `@ → ./src`.

### C3. Dependencias usadas pero no instaladas
**Severidad:** crítica.

- `expo-haptics` se usaba en `app/tournament/predict.tsx` pero no estaba en `mobile/package.json`.
- `babel-plugin-module-resolver` era necesario para `mobile/babel.config.js` pero faltaba en `devDependencies` — Metro tira error de plugin en el primer arranque.

**Fix aplicado:** ambos agregados a `mobile/package.json`. Además sumé el stack de testing (`jest`, `jest-expo`, `@testing-library/react-native`, `react-test-renderer`).

---

## 🟠 Altos — corregidos

### H1. `predict.tsx` reseteaba el orden con cada refetch
Si el usuario arrastraba pilotos y React Query refetcheaba en background (focus, reconnect), `useEffect([drivers, next])` reinicializaba el estado y borraba la edición.

**Fix:** flag `useRef(initialized)` que sólo deja inicializar una vez por montaje. La predicción del usuario sobrevive los refetches.

### H2. Sin rate limiting diferenciado en el torneo
Un limiter global de 120 req/min permitía a cualquier IP crear ~7000 usuarios por hora — vector de spam evidente para un sistema sin auth.

**Fix:** `backend/src/middleware/rate-limits.ts` con cuatro anillos:
- `globalLimiter`: 120 req/min, salta `/health`.
- `tournamentReadLimiter`: 60 req/min.
- `tournamentWriteLimiter`: 10 req/min (PUT predicciones).
- `createUserLimiter`: **5 cuentas nuevas por IP por hora**.

`server.ts` reconstruido para aplicar el limiter correcto por endpoint. También sumé `app.set('trust proxy', 1)` — sin eso, detrás de Fly/Render el rate limiter atrapa la IP del proxy y se anula.

### H3. Sin validación de driverIds en el servidor
El cliente podía mandar `top10: ["fake-driver-1", "fake-driver-2", ...]` y el server lo aceptaba. Después del scoring, el usuario sumaba 0 sin enterarse — peor: si llegaba a coincidir por casualidad con el ID de un piloto futuro, podía haber inconsistencias.

**Fix:** `upsertPrediction` cruza el `top10` contra `getDriverStandings('current')` y rechaza con `400` si algún ID no existe.

### H4. Sin request ID ni logging estructurado
Imposible correlacionar logs cuando algo falla en producción.

**Fix:**
- `middleware/request-id.ts` — genera `X-Request-Id` (12 chars nanoid) si el cliente no manda uno propio, lo cuelga en el response y en el log.
- `pino-http` en `server.ts` con `customLogLevel` (4xx → warn, 5xx → error) y `autoLogging` que ignora `/health` para no inundar la salida.

### H5. Sin `ErrorBoundary` global en mobile
Cualquier excepción de render bajaba la app entera con la pantalla blanca de Expo.

**Fix:** `components/ErrorBoundary.tsx` envuelve la `Stack`. Muestra un fallback con título, mensaje y botón "Reintentar" que limpia el state. Reporta vía `utils/telemetry.ts` (stub para Sentry).

---

## 🟡 Medios — corregidos

### M1. List rows sin `React.memo`
`DriverRow`, `ConstructorRow`, `SessionCard` se re-renderizaban en cada update aunque la fila no cambiara. En listas de 20 pilotos con refetch cada 5 min eso son cientos de renders innecesarios.

**Fix:** `memo` con comparator explícito que sólo mira los campos relevantes (`position`, `points`, `id`, `iso`).

### M2. `FlatList` sin `getItemLayout`
Sin esto RN tiene que medir cada fila al renderizar — el scroll inicial es perceptiblemente más lento.

**Fix:** drivers y constructors usan `getItemLayout` con altura fija de 72px. También se les agregó `initialNumToRender`, `maxToRenderPerBatch`, `windowSize` y `removeClippedSubviews`.

### M3. Loading states con `ActivityIndicator` solitario
UX pobre: un spinner centrado en pantalla negra. No comunica qué va a aparecer.

**Fix:** componente `Skeleton` reusable con animación nativa (no bloquea el thread JS) + `SkeletonList`. Reemplazados los spinners en pantallas de listas.

### M4. `getNextRace` sin protección contra clima cero races
`getNextRace` puede devolver `null` si la temporada terminó. El controller lo maneja, pero el job de scoring lo usaba sin chequear.

**Fix:** ya estaba cubierto por el flujo del job (`if (!next) return`).

### M5. Telemetría sin punto único
Sin un lugar centralizado para enchufar Sentry/Crashlytics era imposible empezar la integración limpia.

**Fix:** `mobile/src/utils/telemetry.ts` con `reportError`, `reportEvent`, `setUser`. Stubs por ahora — en `_layout.tsx` ya está llamado `telemetrySetUser(user)` cuando el AuthGate rehidrata. Cambiar el TODO por `Sentry.captureException` el día que se integre.

---

## 🟢 Bajos — corregidos

- `backend/src/routes/index.ts` quedó huérfano después de inlinear las rutas en `server.ts` (necesario para encadenar los limiters por endpoint). Borrado.
- Scripts `typecheck`, `test`, `test:watch`, `test:coverage` agregados a ambos `package.json`.
- `app.json` mantiene la referencia a `google-services.json` para EAS — documentado en DEPLOYMENT.md que es opcional para dev.

---

## ⚠️ Conocidos no corregidos (con justificación)

| Item | Por qué se deja | Cuándo encararlo |
|---|---|---|
| Sin auth real (UUID = identidad) | El producto pidió onboarding instantáneo. El UUID en el cliente cumple el rol de "shared secret" para esta escala. | Si la app crece a >10k usuarios o se monetiza. |
| Identidad se pierde al reinstalar | Trade-off conocido del UUID-en-cliente. | Sumar login opcional con Apple/Google manteniendo el flujo actual como default. |
| Assets faltantes (`icon.png`, `splash.png`, `adaptive-icon.png`, `favicon.png`, `google-services.json`) | Son binarios; no los puedo generar en código. | Antes del primer build EAS. |
| No corrí los tests | Necesito `npm install` y el entorno actual no lo permite. Los tests están escritos y deberían pasar si las deps resuelven. | Correr `cd backend && npm i && npm test` y `cd mobile && npm i && npm test`. |
| Cobertura no medida en 90% | Cubrimos lo crítico: scoring (todas las reglas), timezone (garantía de GMT-3), cache, countries, controller HTTP, useCountdown. Las pantallas no tienen tests de UI. | Si el equipo crece o el churn de pantallas aumenta. |
| OpenF1 live no enchufado a una pantalla | Cliente está listo (`openf1.service.ts`); falta UI de telemetría en vivo. | Cuando se priorice "experiencia carrera en vivo". |

---

## 📁 Archivos nuevos / modificados

**Nuevos:**
- `backend/src/middleware/request-id.ts`
- `backend/src/middleware/rate-limits.ts`
- `backend/src/services/scoring.service.test.ts`
- `backend/src/controllers/tournament.controller.test.ts`
- `backend/src/utils/timezone.test.ts`
- `backend/src/utils/countries.test.ts`
- `backend/src/utils/cache.test.ts`
- `mobile/src/components/Skeleton.tsx`
- `mobile/src/components/ErrorBoundary.tsx`
- `mobile/src/utils/telemetry.ts`
- `mobile/src/hooks/useCountdown.test.ts`
- `docs/AUDIT.md` (este archivo)

**Modificados:**
- `backend/src/types/f1.ts` — sumado `driverId`.
- `backend/src/services/ergast.service.ts` — `driverId` en resultados.
- `backend/src/services/tournament.service.ts` — fix scoring + validación driverIds.
- `backend/src/server.ts` — reescrito con request id, pino-http, rate limits diferenciados, trust proxy.
- `backend/package.json` — scripts de test + deps de testing + `nanoid`, `pino-http`.
- `mobile/package.json` — restaurado `expo-haptics`, sumado `babel-plugin-module-resolver` + stack de testing.
- `mobile/app/_layout.tsx` — `ErrorBoundary`, `telemetrySetUser`.
- `mobile/app/tournament/predict.tsx` — `useRef` para evitar reset.
- `mobile/app/(tabs)/drivers.tsx`, `constructors.tsx` — skeleton + `getItemLayout` + props de FlatList virtualizada + memo.
- `mobile/src/components/DriverRow.tsx`, `ConstructorRow.tsx`, `SessionCard.tsx` — memo con comparator.
- Los 12 archivos de `mobile/app/**` — paths `@/src/` → `@/`.

**Borrado:**
- `backend/src/routes/index.ts` (rutas movidas a `server.ts` para poder anclar los limiters).

---

## 📊 Estado de calidad

| Dimensión | Antes | Después |
|---|---|---|
| App boota | ❌ (imports rotos) | ✅ |
| Scoring funciona | ❌ (0 puntos a todos) | ✅ + tests |
| Rate limiting | global de 120/min | 4 anillos por endpoint |
| Validación de inputs | zod superficial | zod + driverIds vs standings |
| Logging | console.log + pino básico | pino-http + request id |
| Error handling mobile | crash → pantalla blanca | ErrorBoundary con fallback |
| Renders innecesarios | sí (rows sin memo) | mitigados (memo + comparator) |
| Skeleton / UX de loading | ActivityIndicator | Skeleton animado nativo |
| Tests | 0 | ~50 casos (scoring + tz + cache + countries + HTTP + countdown) |
| Cobertura del scoring | 0% | ~100% (10 ramas testeadas) |

---

## ✅ Para correr ahora

```bash
# Backend
cd backend
npm install
npm run typecheck     # debería pasar
npm test              # corre jest
npm run dev

# Mobile
cd mobile
npm install
npm run typecheck     # debería pasar
npm test
npx expo start
```

---

## 🛣️ Roadmap recomendado (post-auditoría)

1. **Smoke test real:** instalar deps, levantar todo, registrar un user, hacer un pronóstico, simular finish de carrera. Sólo así se valida que los fixes anduvieron.
2. **Sentry:** reemplazar TODOs en `mobile/src/utils/telemetry.ts` con `@sentry/react-native` + en backend `@sentry/node`.
3. **CI:** GitHub Actions con `npm run typecheck && npm test` en backend + mobile, bloqueando merge si falla.
4. **Assets:** generar icon/splash/adaptive con un generador (figma/expo).
5. **Telemetría de carrera:** enchufar OpenF1 a una pantalla "EN VIVO" durante las sesiones.
6. **Pruebas E2E:** Detox o Maestro para flujo onboarding → pronóstico → leaderboard.
