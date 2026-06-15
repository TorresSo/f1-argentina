# Guía de despliegue — F1 Argentina

## 0. Pre-requisitos

- Node 20.x (`nvm install 20`)
- PostgreSQL 16 local o cloud (Neon, Supabase, Railway)
- Cuenta de Expo + EAS (`npm i -g eas-cli`)
- Cuenta de OpenWeather (key gratuita) → `OPENWEATHER_API_KEY`
- Opcional: cuenta Fly.io o Render para el backend

---

## 1. Levantar local

### Backend

```bash
cd backend
cp .env.example .env
# editar DATABASE_URL y OPENWEATHER_API_KEY
npm install
npm run db:init
npm run dev
```

Verificá:

```bash
curl http://localhost:4000/api/v1/health
curl http://localhost:4000/api/v1/schedule/next | jq .race.name
```

### Mobile

```bash
cd mobile
cp .env.example .env
# si el backend corre en otra IP (ej. tu LAN para Expo Go), editar:
# EXPO_PUBLIC_API_URL=http://192.168.0.X:4000/api/v1
npm install
npx expo start
```

- Presioná `a` para Android o `i` para iOS (necesitás Xcode/Android Studio).
- O escaneá el QR con la app **Expo Go**.

---

## 2. Deploy backend (Fly.io)

```bash
cd backend
fly launch --no-deploy        # generá fly.toml
fly postgres create --name f1ar-db --region eze
fly postgres attach f1ar-db
fly secrets set \
  OPENWEATHER_API_KEY=xxx \
  EXPO_ACCESS_TOKEN=xxx \
  NODE_ENV=production
fly deploy
```

`fly.toml` mínimo:

```toml
app = "f1-argentina-api"
primary_region = "eze"

[build]
  builder = "paketobuildpacks/builder:base"

[env]
  PORT = "4000"

[[services]]
  internal_port = 4000
  protocol = "tcp"
  [[services.ports]]
    port = 80
    handlers = ["http"]
  [[services.ports]]
    port = 443
    handlers = ["tls", "http"]
```

Después correr la inicialización de DB una sola vez:

```bash
fly ssh console -C "node dist/scripts/init-db.js"
```

### Alternativa: Render

1. New → Web Service → conectar repo
2. Build: `cd backend && npm ci && npm run build`
3. Start: `cd backend && npm start`
4. Env vars: las mismas
5. Add Postgres add-on → copiar `DATABASE_URL`

---

## 3. Deploy mobile (EAS Build + Submit)

### Setup único

```bash
cd mobile
eas login
eas init                # crea projectId, lo pegás en app.json
```

### Variables de entorno

```bash
eas secret:create --scope project \
  --name EXPO_PUBLIC_API_URL \
  --value https://f1-argentina-api.fly.dev/api/v1
```

### Build de pruebas (dev client)

```bash
eas build --profile development --platform android
eas build --profile development --platform ios
```

### Build de producción

`eas.json`:

```json
{
  "cli": { "version": ">= 13.0.0" },
  "build": {
    "production": {
      "android": { "buildType": "app-bundle" },
      "ios": { "image": "latest" }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-play-service-account.json",
        "track": "production"
      },
      "ios": {
        "appleId": "tu@email.com",
        "ascAppId": "1234567890",
        "appleTeamId": "ABCDE12345"
      }
    }
  }
}
```

```bash
eas build --profile production --platform all
eas submit --profile production --platform all
```

---

## 4. Push notifications

### iOS

1. Generar APNs Key en developer.apple.com.
2. `eas credentials` → seleccionar `iOS` → cargar el Key.
3. EAS lo asocia con el bundle id.

### Android

1. Crear proyecto en Firebase Console.
2. Descargar `google-services.json` y colocarlo en `mobile/`.
3. EAS lo detecta automáticamente en build.

### Validación end-to-end

```bash
# Desde el backend, en una sesión Node:
node -e "require('./dist/services/notifications.service').broadcast('Test', 'F1 Argentina ✅')"
```

Debería aparecer en el device. Si no, revisar:
- token registrado (`SELECT * FROM push_tokens`)
- `EXPO_ACCESS_TOKEN` cargado
- canal `f1-events` creado (lo hace `expo-notifications` al primer permiso)

---

## 5. Monitoreo

- **Backend**: agregar Sentry SDK (`@sentry/node`) en `src/index.ts`.
- **Mobile**: agregar `sentry-expo`.
- **Uptime**: BetterStack pingueando `/api/v1/health` cada 1 min.
- **Logs**: pino → stdout, Fly.io los agarra; para retención usar Logtail o Axiom.

---

## 6. Rollback

```bash
fly releases                      # ver últimas N
fly releases rollback v23
```

Para mobile, en App Store / Play Console se hace "Halt rollout" del último build y se vuelve a publicar el anterior.

---

## 7. Smoke test post-deploy

Después de cada deploy importante, correr:

```bash
curl -s https://f1-argentina-api.fly.dev/api/v1/health | jq .
curl -s https://f1-argentina-api.fly.dev/api/v1/schedule/next | jq '.race | {name, round, raceStartsAt}'
curl -s https://f1-argentina-api.fly.dev/api/v1/standings/drivers | jq '.standings | length'
```

Si los tres salen con datos coherentes, el deploy está OK.
