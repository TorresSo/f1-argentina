# Arquitectura — F1 Argentina

## Vista general

```
┌──────────────────┐         ┌────────────────────────┐
│   Mobile (Expo)  │  HTTPS  │   Backend (Express)    │         ┌─────────────┐
│  TanStack Query  │ ──────► │  Normalización + Cache │ ──────► │ Jolpica/    │
│  Zustand store   │         │  Cron jobs + Push      │         │ Ergast API  │
└──────────────────┘         └────────────────────────┘         └─────────────┘
                                       │                                   │
                                       ▼                                   ├──► OpenF1
                                ┌──────────────┐                           │
                                │  PostgreSQL  │                           └──► OpenWeather
                                │  push tokens │
                                │  snapshots   │
                                └──────────────┘
```

## Principios

1. **El cliente nunca habla con APIs externas.** Todas las requests salen del backend. Ventajas:
   - Una sola normalización a horario Argentina (no se trustea el reloj del cliente).
   - Cache compartida entre todos los usuarios.
   - Fallback con `standings_snapshot` si la API externa se cae.
   - Una sola fuente de verdad para los nombres en español ("Gran Premio de Italia").
2. **GMT-3 forzado.** `utils/timezone.ts` usa `date-fns-tz` con `America/Argentina/Buenos_Aires`. El frontend solo recibe strings ya formateados + el ISO original para cuentas regresivas.
3. **Cache por capas:**
   - `NodeCache` en memoria para el backend (TTLs configurables por endpoint).
   - `TanStack Query` en el cliente (`staleTime: 5 min`, refetch on focus, refetch on reconnect).
   - Snapshots en Postgres para resiliencia (escritos por los jobs).
4. **Polling > WebSockets** para este MVP. Más simple, escala bien con cache, y los eventos no son tan frecuentes como para justificar la complejidad. Si más adelante hace falta posición en vivo durante una carrera, se puede sumar SSE o WebSocket en `/race/:round/live`.

## Backend

```
backend/src/
├── config/        env validado con zod, pool de pg, pino
├── services/      clientes externos (ergast, openf1, weather) + notifs
├── routes/        index.ts arma /api/v1/*
├── controllers/   handlers Express (delgados, delegan en services)
├── jobs/          cron: standings (5 min) + arranque de sesión (30 s)
├── middleware/    error handler, rate limit en server.ts
├── utils/         timezone, cache, countries
└── types/         contrato compartido con el cliente
```

### Endpoints

| Método | Path                          | Descripción                                     |
|--------|-------------------------------|-------------------------------------------------|
| GET    | `/api/v1/health`              | health check                                    |
| GET    | `/api/v1/schedule`            | calendario completo de la temporada             |
| GET    | `/api/v1/schedule/next`       | próxima carrera (la primera con start > now)    |
| GET    | `/api/v1/standings/drivers`   | tabla de pilotos                                |
| GET    | `/api/v1/standings/constructors` | tabla de constructores                       |
| GET    | `/api/v1/race/:round`         | detalle de GP + clima                           |
| GET    | `/api/v1/race/:round/results` | resultados (`?session=race|qualifying`)         |
| POST   | `/api/v1/push/register`       | registra token Expo para push                   |

### Jobs

- `POLL_STANDINGS_CRON` (`*/5 * * * *`): invalida caché, recarga drivers/constructors, dispara push si cambió el líder.
- `POLL_LIVE_CRON` (`*/30 * * * * *`): cada 30 s revisa si alguna sesión arranca en los próximos 60 s y manda push una sola vez.

### Persistencia (Postgres)

- `push_tokens` — registro de devices Expo.
- `notification_preferences` — preferencias por usuario.
- `standings_snapshot`, `schedule_snapshot` — fallback offline.

No guardamos cada carrera/piloto/equipo; la fuente sigue siendo Ergast.

## Mobile

```
mobile/
├── app/                       rutas Expo Router (tipadas)
│   ├── _layout.tsx            QueryClient + SafeArea + Stack
│   ├── (tabs)/                Home · Calendario · Pilotos · Equipos
│   └── race/[round].tsx       detalle dinámico
└── src/
    ├── api/                   cliente Axios + funciones por dominio
    ├── components/            GlassCard, Countdown, HeroNextRace, …
    ├── hooks/                 useNextRace, useStandings, useCountdown, …
    ├── store/                 settings Zustand persistido en AsyncStorage
    ├── theme/                 paleta Ferrari + tipografía + spacing
    ├── utils/                 banderas (ISO-2 → emoji)
    └── constants/             colores de equipos
```

### Estado

- **TanStack Query** maneja todo lo del servidor (cache, refetch, loading/error).
  Configurado con `focusManager` para refetch cuando la app vuelve al foreground.
- **Zustand + AsyncStorage** sólo para settings: preferencias de notificaciones,
  piloto favorito, token Expo registrado.

### Diseño

- Dark mode por defecto (`userInterfaceStyle: dark` en `app.json`).
- Glassmorphism con `expo-blur` + `expo-linear-gradient` (`GlassCard`).
- Tipografía: System (San Francisco / Roboto) con pesos 700-900 para títulos.
- Acento único: Ferrari `#E10600`. Estados live usan `#FF2D2D` con glow.
- Sombras intensas en hero y tarjetas de líder (`shadows.red`).

### Push

Expo Notifications. El device pide permiso en el primer ingreso, envía su token
al backend (`POST /push/register`) y el backend lo guarda en `push_tokens`.
Los cron jobs hacen broadcast con `expo-server-sdk`.

## Decisiones explicadas

| Decisión                              | Por qué                                                                  |
|---------------------------------------|--------------------------------------------------------------------------|
| Jolpica-F1 en lugar de Ergast original | Ergast quedó deprecada a fin de 2024; Jolpica es el mirror community-maintained con el mismo contrato. |
| OpenF1 como secundario                | Para telemetría/sesiones en vivo, complementa a Jolpica.                 |
| Normalización en el backend           | Único lugar donde convertir GMT-3, traducir nombres y unificar contratos. |
| TanStack Query v5                     | Manejo robusto de cache, refetch on focus/reconnect, sin reinventar.     |
| Expo Router con typed routes          | Deep-linking gratis (`f1ar://race/14`) y typed `router.push`.            |
| Zustand                               | Más liviano que Redux para el poco estado de cliente que hay.            |
| Auth "fake" del torneo                | El cliente genera un UUID v4 y manda nombre + UUID al backend. Sin email/password = onboarding instantáneo, identidad reseteable al reinstalar. |
| Scoring asíncrono con cron            | Cada 10 min revisa carreras con `start + 1h < now < start + 6h` que aún no estén en `scored_races`, las puntúa y dispara push. Idempotente. |

## 🏆 Módulo Torneo (Prode)

Flujo end-to-end:

```
Usuario abre la app primera vez
        │
        ▼
  /onboarding ── ingresa nombre ── genera UUID local ── POST /tournament/users
        │                                                       │
        ▼                                                       ▼
  Zustand (persisted)                                tournament_users (Postgres)
        │
        ▼
  Tab "🏆 Torneo" — GET /next-prediction
        │
        ▼
  Pantalla /tournament/predict
   · Drag & drop con react-native-draggable-flatlist
   · Si reorderea uno, el orden 1..10 se manda en PUT
   · Validación de cierre: backend rechaza con 403 si Date.now() >= locksAt
        │
        ▼
  Cron `*/10 * * * *` detecta carrera finalizada
   · Trae resultados oficiales (Ergast/Jolpica)
   · Para cada predicción no puntuada llama scorePrediction()
   · Inserta race_scores y marca scored_races
   · Broadcast push "🏆 Resultados del Prode"
        │
        ▼
  Leaderboard reagrega con RANK() por carrera para calcular wins/podiums
```

Las decisiones clave:

- **El UUID se genera en cliente** (`crypto.getRandomValues`). El backend solo lo valida y lo persiste. Si se reinstala la app, se pierde la identidad — eso es aceptable porque es un juego con amigos sin valor monetario, y la fricción de un login real lo mataría.
- **Lock en server, countdown en cliente**. El cliente muestra el countdown pero la verdad la tiene el server: aunque alguien tenga el reloj cambiado, el `PUT` se rechaza si `now >= raceStart - 5min`.
- **Idempotencia del scoring**: `scored_races` evita doble puntuación si el job corre dos veces sobre la misma carrera (por ejemplo después de un reinicio del proceso).
- **`top10` se guarda como `TEXT[]`** en lugar de tabla normalizada `prediction_drivers(user_id, round, position, driver_id)` porque la consulta siempre es "el array completo de este usuario para esta carrera" — normalizar agregaría joins sin beneficio.
