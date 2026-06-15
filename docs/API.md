# API Reference — F1 Argentina

Base URL: `https://<host>/api/v1`. Todas las respuestas en JSON. Todos los horarios ya vienen en GMT-3 (Argentina) además del ISO original en UTC.

## Health

### `GET /health`

```json
{ "ok": true, "ts": "2026-06-12T18:23:00.000Z" }
```

---

## Schedule

### `GET /schedule?season=current`

Devuelve el calendario completo de la temporada (parámetro opcional `season`, default `current`).

```json
{
  "count": 24,
  "races": [
    {
      "season": 2026,
      "round": 14,
      "name": "Gran Premio de Italia",
      "shortName": "Italia",
      "circuit": {
        "id": "monza",
        "name": "Autodromo Nazionale Monza",
        "locality": "Monza",
        "country": "Italy",
        "countryCode": "IT",
        "lat": 45.6156,
        "lng": 9.2811
      },
      "sessions": [
        { "key": "fp1", "label": "Práctica Libre 1", "startsAt": { /* ver abajo */ } },
        { "key": "fp2", "label": "Práctica Libre 2", "startsAt": { /* ... */ } },
        { "key": "fp3", "label": "Práctica Libre 3", "startsAt": { /* ... */ } },
        { "key": "qualifying", "label": "Clasificación", "startsAt": { /* ... */ } },
        { "key": "race", "label": "Carrera", "startsAt": { /* ... */ } }
      ],
      "raceStartsAt": { /* SessionTime */ },
      "isUpcoming": true,
      "isLive": false
    }
  ]
}
```

#### `SessionTime`

```json
{
  "iso": "2026-09-06T13:00:00.000Z",
  "argISO": "2026-09-06T10:00:00-03:00",
  "date": "2026-09-06",
  "time": "10:00",
  "dayLabel": "domingo",
  "fullLabel": "domingo 6 de septiembre, 10:00"
}
```

### `GET /schedule/next`

```json
{ "race": { /* misma estructura que un Race */ } }
```

`404` si no hay más carreras en la temporada.

---

## Standings

### `GET /standings/drivers`

```json
{
  "count": 20,
  "standings": [
    {
      "position": 1,
      "points": 310,
      "wins": 5,
      "driver": {
        "id": "piastri",
        "code": "PIA",
        "firstName": "Oscar",
        "lastName": "Piastri",
        "nationality": "Australian",
        "nationalityCode": "AU",
        "permanentNumber": 81
      },
      "team": { "id": "mclaren", "name": "McLaren" }
    }
  ]
}
```

### `GET /standings/constructors`

```json
{
  "count": 10,
  "standings": [
    {
      "position": 1,
      "points": 605,
      "wins": 9,
      "pointsBehindLeader": 0,
      "team": {
        "id": "mclaren",
        "name": "McLaren",
        "nationality": "British",
        "nationalityCode": "GB"
      }
    }
  ]
}
```

---

## Race detail

### `GET /race/:round`

```json
{
  "race": { /* Race */ },
  "weather": {
    "tempC": 24,
    "feelsLikeC": 25,
    "description": "cielo despejado",
    "icon": "01d",
    "humidity": 48,
    "windKph": 12
  }
}
```

`weather` puede ser `null` si OpenWeather no está configurada o no hay coords.

### `GET /race/:round/results?session=race|qualifying`

```json
{
  "session": "race",
  "count": 20,
  "results": [
    {
      "position": 1,
      "driverCode": "PIA",
      "driverName": "Oscar Piastri",
      "team": "McLaren",
      "time": "1:21:42.503",
      "status": "Finished",
      "points": 26,
      "fastestLap": true
    }
  ]
}
```

---

## Push

### `POST /push/register`

```json
{ "token": "ExponentPushToken[xxx]", "userId": "optional-user-id" }
```

`201 { "ok": true }`

---

## 🏆 Torneo (Prode)

### `POST /tournament/users`

Crea (o reusa, si ya existe) un usuario del torneo. El `id` lo genera el cliente como UUID v4 — no hay registro, ni email, ni password.

```json
{ "id": "94b1…", "name": "Tano" }
```

`201 { "user": { "id", "name", "createdAt" } }`

### `GET /tournament/users/:id`

Devuelve el usuario o `404` si no existe.

### `GET /tournament/users/:userId/next-prediction`

```json
{
  "race": { /* Race */ },
  "prediction": {
    "userId": "94b1…",
    "season": 2026,
    "round": 14,
    "top10": ["piastri", "norris", "verstappen", "..."],
    "submittedAt": "2026-09-05T18:23:00.000Z",
    "locksAt": "2026-09-06T12:55:00.000Z",
    "locked": false
  }
}
```

`top10` vacío `[]` si todavía no pronosticó. `locksAt = raceStart − 5 min`. `locked: true` cuando ya pasó.

### `PUT /tournament/users/:userId/predictions/:round`

```json
{ "top10": ["piastri", "norris", "verstappen", "leclerc", "russell", "..."] }
```

`200 { "prediction": { ... } }` · `403` si los pronósticos están cerrados.

### `GET /tournament/leaderboard?scope=global|weekly|annual`

```json
{
  "scope": "global",
  "count": 42,
  "entries": [
    { "userId": "...", "name": "Nico", "totalPoints": 540, "wins": 3, "podiums": 8, "perfectRaces": 2, "position": 1 }
  ]
}
```

### `GET /tournament/users/:userId/profile`

```json
{
  "profile": {
    "user": { "id", "name", "createdAt" },
    "totalPoints": 254,
    "position": 12,
    "wins": 0,
    "podiums": 3,
    "perfectRaces": 1,
    "history": [
      { "season": 2026, "round": 14, "raceName": "Gran Premio de Italia", "points": 38, "position": 4 }
    ]
  }
}
```

### Algoritmo de puntuación

| Evento                                             | Puntos    |
|----------------------------------------------------|-----------|
| Piloto en posición exacta                          | +10       |
| Piloto en mi Top 10 pero en otra posición          | +3        |
| Ganador correcto (bonus)                           | +20       |
| Los 3 pilotos del podio en mi Top 3 (cualquier orden) | +30    |
| Top 3 exacto                                       | +50       |

Todos los bonos se acumulan. Un Top 3 exacto vale: 30 (posiciones) + 20 (ganador) + 30 (podio) + 50 (top3 exacto) = **130 puntos sólo por el podio**.

---

## Errores

```json
{ "error": { "message": "round inválido", "code": "INTERNAL" } }
```

| Código | Status | Cuándo                                            |
|--------|--------|---------------------------------------------------|
| 400    | bad request | parámetros inválidos                         |
| 404    | not found   | recurso inexistente                          |
| 429    | rate limit  | más de 120 reqs/min desde la misma IP        |
| 5xx    | upstream    | falla del proveedor externo (Ergast/OpenF1)  |
