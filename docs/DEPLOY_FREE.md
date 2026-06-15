# 🚀 Deploy gratis: PWA en Vercel + API en Fly.io + DB en Neon

Stack 100% gratis para arrancar. Tiempo estimado de primera puesta: **45 min**.

```
┌─────────────────────┐   HTTPS    ┌──────────────────────┐
│  Vercel (PWA)       │ ─────────► │  Fly.io (Express)    │
│  f1-argentina.app   │            │  región eze (Bs As)  │
└─────────────────────┘            └──────────┬───────────┘
                                              │ Postgres TLS
                                              ▼
                                   ┌──────────────────────┐
                                   │  Neon (PostgreSQL)   │
                                   └──────────────────────┘
```

---

## 1. Postgres en Neon (5 min)

1. Ir a [neon.tech](https://neon.tech) y crear cuenta con GitHub.
2. **New Project** → nombre `f1-argentina`, región **South America (São Paulo)** o la más cercana disponible.
3. En el dashboard, copiar la **Connection string** (formato `postgresql://user:pass@ep-xxxxx.aws.neon.tech/neondb?sslmode=require`).
4. Guardala. La vas a pegar en Fly como `DATABASE_URL`.

> 💡 El free tier de Neon pausa la DB después de 5 min sin queries y la despierta en <1s al primer request. Para nuestra app, irrelevante: las cron jobs cada 5 min la mantienen viva.

---

## 2. API en Fly.io (15 min)

### Pre-reqs

```bash
# Instalar flyctl
# macOS:        brew install flyctl
# Windows:      iwr https://fly.io/install.ps1 -useb | iex
# Linux:        curl -L https://fly.io/install.sh | sh

fly auth signup    # te pide tarjeta — no cobra mientras estés en free tier
```

### Deploy

```bash
cd backend

# Primera vez: crear la app sin deployar todavía.
fly launch --no-deploy --copy-config --name f1-argentina-api --region eze
```

Cuando pregunte si querés crear DB, decile **NO** (usamos Neon).

```bash
# Secrets (incluye la connection string de Neon):
fly secrets set \
  DATABASE_URL="postgresql://user:pass@ep-xxxxx.aws.neon.tech/neondb?sslmode=require" \
  OPENWEATHER_API_KEY="tu-key-de-openweather" \
  EXPO_ACCESS_TOKEN=""

# Deploy
fly deploy
```

El `release_command` en `fly.toml` corre automáticamente `node dist/scripts/init-db.js` antes de cada deploy, así que la DB se inicializa sola en el primer despliegue.

### Verificar

```bash
fly status
curl https://f1-argentina-api.fly.dev/api/v1/health
# {"ok":true,"ts":"2026-06-13T..."}

curl https://f1-argentina-api.fly.dev/api/v1/schedule/next | jq .race.name
```

### Si algo falla

```bash
fly logs              # logs en vivo
fly ssh console       # shell dentro del container
fly status            # estado de la VM
```

---

## 3. PWA en Vercel (10 min)

### Setup

1. Pushear el proyecto a GitHub (`f1-argentina`).
2. En [vercel.com](https://vercel.com) → **Add New → Project** → seleccionar el repo.
3. **Root Directory**: `mobile`
4. **Build Command**: Vercel detecta `vercel.json` automáticamente; no toques nada.
5. **Environment Variables**:
   ```
   EXPO_PUBLIC_API_URL = https://f1-argentina-api.fly.dev/api/v1
   ```
6. Deploy.

### Verificar

- Abrir la URL `https://f1-argentina.vercel.app` (o el dominio que te dé Vercel).
- En Chrome Android: debería aparecer el banner "Agregar a pantalla de inicio".
- En Safari iOS: Compartir → "Añadir a inicio".
- La app debería arrancar en modo standalone (sin barra del browser).

### Dominio propio (opcional, gratis)

1. Vercel → Project → Settings → Domains → Add.
2. Si tenés `.com.ar`, configurarlo desde nic.ar apuntando los nameservers a Vercel o agregando un `CNAME`.

---

## 4. Verificación end-to-end

Probá esto en orden con tu device:

1. [ ] Abrir la URL en el celular → onboarding aparece.
2. [ ] Elegir nombre → entra al home con el próximo GP.
3. [ ] Tab "Pilotos" → trae las posiciones del Mundial actual (vía Jolpica-Ergast).
4. [ ] Tab "Torneo" → mostrar countdown a cierre + botón "Hacer pronóstico".
5. [ ] Arrastrar pilotos y guardar → debería decir "Pronóstico guardado".
6. [ ] Verificar que se guardó: `psql $DATABASE_URL -c "SELECT * FROM predictions;"`

---

## 5. Costos cuando crezca

Mientras seas <10k usuarios/día seguís en free tier. Después:

| Item | Trigger | Costo aprox |
|---|---|---|
| Fly.io | >256MB RAM o >3 VMs always-on | ~US$5/mes por VM extra |
| Neon | >3GB de DB | US$19/mes (Launch plan) |
| Vercel | Tráfico >100GB/mes | US$20/mes (Pro) |

Si llega ese día, el primer ajuste es **caché agresivo en el front** (ya está con TanStack Query, falta extender el `staleTime`) y **edge caching en Vercel** para los GETs.

---

## 6. Troubleshooting rápido

| Síntoma | Causa probable | Fix |
|---|---|---|
| `fly deploy` tira "no machines" | El primer deploy a veces no escala. | `fly scale count 1` |
| API responde pero standings vacíos | Jolpica-Ergast cayó. | Ver `fly logs`. Reintentar en 5 min, ellos suelen volver rápido. |
| PWA no instala en iOS | Safari requiere HTTPS válido + favicon + manifest. | Verificar que `dist/manifest.json` se generó. |
| Postgres "too many connections" | Pool por defecto = 10 + Neon free = 10 conns. | Ya está bien. Si crece, bajar `max` en `database.ts`. |
| Cron jobs no corren | La VM puede dormirse si `auto_stop_machines = true`. | El `fly.toml` ya lo fuerza a `false` con `min_machines_running = 1`. |

---

## 7. Estado final esperado

```
✅ https://f1-argentina.vercel.app           (PWA)
✅ https://f1-argentina-api.fly.dev/api/v1   (Backend)
✅ Neon DB conectada y poblada
✅ Cron jobs corriendo cada 5/10 min
✅ Cero costos mensuales
```
