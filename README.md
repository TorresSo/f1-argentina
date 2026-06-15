# 🏁 F1 Argentina

Aplicación móvil premium de Fórmula 1 pensada exclusivamente para fanáticos argentinos.
Todos los horarios se muestran en **GMT-3 (America/Argentina/Buenos_Aires)**.

> Inspiración visual: F1 oficial · Apple Sports · OneFootball · DAZN · F1 TV
> Paleta: rojo Ferrari · negro carbono · blanco brillante. Dark mode por defecto.

---

## Stack

| Capa        | Tecnología                                                    |
|-------------|---------------------------------------------------------------|
| Mobile      | React Native + Expo (SDK 51) · TypeScript · Expo Router       |
| Estado      | TanStack Query (React Query v5) · Zustand                     |
| Backend     | Node.js 20 · Express · TypeScript                             |
| DB / Caché  | PostgreSQL 16 · cache en memoria (NodeCache) opcional Redis   |
| Datos F1    | Jolpica-F1 (Ergast-compatible) · OpenF1 · OpenWeather         |
| Push        | Expo Notifications                                            |

---

## Estructura del repo

```
f1-argentina/
├── backend/         # API REST que normaliza datos F1 a GMT-3
│   ├── src/
│   │   ├── config/        # env, db, constantes
│   │   ├── services/      # clientes Ergast/OpenF1/Weather
│   │   ├── routes/        # /schedule /standings /race /results
│   │   ├── controllers/   # handlers
│   │   ├── jobs/          # polling / sync programado
│   │   ├── middleware/    # error handler, rate limit
│   │   ├── utils/         # timezone, cache
│   │   └── types/         # contratos compartidos
│   └── db/                # SQL de inicialización
│
├── mobile/          # App Expo
│   ├── app/               # rutas Expo Router
│   │   ├── (tabs)/        # Home · Calendario · Pilotos · Equipos
│   │   └── race/[round]/  # detalle de cada GP
│   └── src/
│       ├── api/           # cliente HTTP + hooks por dominio
│       ├── components/    # GlassCard, Countdown, HeroNextRace…
│       ├── hooks/         # useNextRace, useCountdown…
│       ├── theme/         # colores, tipografía, spacing
│       ├── store/         # Zustand (settings, notifs)
│       └── utils/         # tiempo, banderas
│
└── docs/                  # arquitectura, deploy, API
```

---

## Quickstart

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:init        # crea las tablas
npm run dev            # http://localhost:4000
```

### 2. Mobile

```bash
cd mobile
cp .env.example .env   # apuntar EXPO_PUBLIC_API_URL al backend
npm install
npx expo start
```

Escaneá el QR con **Expo Go** desde tu Android/iPhone, o presioná `a` / `i` para emulador.

---

## Funcionalidades core

- **Próximo GP destacado** con bandera, circuito y cuenta regresiva en vivo.
- **Cronograma completo** del fin de semana: FP1 · FP2 · FP3 · Sprint Shootout · Sprint · Qualy · Race.
- **Calendario** de toda la temporada con scroll-to-now.
- **Pilotos** y **Constructores** actualizados automáticamente con TanStack Query (`staleTime: 5 min`, refetch al volver al foco).
- **Detalle de carrera**: mapa del circuito, longitud, vueltas, récord de vuelta, clima.
- **Push notifications**: inicio de cada sesión + cambio de líder del campeonato.
- **100% horario Argentina** — la conversión vive en el backend, no se trustea al cliente.
- **🏆 Torneo (Prode)** integrado: onboarding instantáneo (solo nombre, sin email/password), drag & drop del Top 10, cierre automático 5 min antes de la largada, scoring automático cuando termina la carrera, ranking global/semanal/anual y perfil con historial. Reglas: +10 puesto exacto, +3 en Top 10, +20 ganador, +30 podio completo, +50 Top 3 exacto.

---

## Próximos pasos sugeridos

1. Integrar logos de equipos (`mobile/assets/teams/`) y fotos oficiales de pilotos.
2. Agregar telemetría en vivo desde OpenF1 (`/v1/car_data`) durante sesiones.
3. Activar Sentry en backend + mobile.
4. Deploy: Fly.io / Render para el backend, EAS Build + EAS Submit para la app.

Ver:
- [`docs/DEPLOY_FREE.md`](docs/DEPLOY_FREE.md) — **Deploy gratis** en Vercel (PWA) + Fly.io (API) + Neon (Postgres). Tiempo estimado: 45 min.
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Deploy con builds nativos (Google Play / App Store) cuando llegue ese día.
- [`docs/AUDIT.md`](docs/AUDIT.md) — Informe de la auditoría 2026-06-13 (bugs encontrados, fixes aplicados, tests sumados).
