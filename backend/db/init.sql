-- F1 Argentina: schema mínimo
-- Solo guardamos lo que NO obtenemos de las APIs externas: tokens, prefs, prode.

-- ---------------- Push & prefs ----------------

CREATE TABLE IF NOT EXISTS push_tokens (
  token       TEXT PRIMARY KEY,
  user_id     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS push_tokens_user_idx ON push_tokens(user_id);

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id            TEXT PRIMARY KEY,
  notify_practice    BOOLEAN NOT NULL DEFAULT TRUE,
  notify_qualifying  BOOLEAN NOT NULL DEFAULT TRUE,
  notify_sprint      BOOLEAN NOT NULL DEFAULT TRUE,
  notify_race        BOOLEAN NOT NULL DEFAULT TRUE,
  notify_results     BOOLEAN NOT NULL DEFAULT TRUE,
  notify_leader      BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------- Snapshots de F1 (fallback) ----------------

CREATE TABLE IF NOT EXISTS standings_snapshot (
  kind        TEXT NOT NULL,           -- 'drivers' | 'constructors'
  season      INTEGER NOT NULL,
  payload     JSONB NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (kind, season)
);

CREATE TABLE IF NOT EXISTS schedule_snapshot (
  season      INTEGER PRIMARY KEY,
  payload     JSONB NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------- 🏆 Torneo (Prode) ----------------

CREATE TABLE IF NOT EXISTS tournament_users (
  id            UUID PRIMARY KEY,
  email         TEXT UNIQUE,
  password_hash TEXT,
  name          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS predictions (
  user_id      UUID NOT NULL REFERENCES tournament_users(id) ON DELETE CASCADE,
  season       INTEGER NOT NULL,
  round        INTEGER NOT NULL,
  top10        TEXT[] NOT NULL,         -- 10 driverIds en orden
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, season, round)
);
CREATE INDEX IF NOT EXISTS predictions_race_idx ON predictions(season, round);

CREATE TABLE IF NOT EXISTS race_scores (
  user_id          UUID NOT NULL REFERENCES tournament_users(id) ON DELETE CASCADE,
  season           INTEGER NOT NULL,
  round            INTEGER NOT NULL,
  points           INTEGER NOT NULL,
  exact_positions  INTEGER NOT NULL DEFAULT 0,
  in_top10         INTEGER NOT NULL DEFAULT 0,
  winner_correct   BOOLEAN NOT NULL DEFAULT FALSE,
  podium_correct   BOOLEAN NOT NULL DEFAULT FALSE,
  top3_exact       BOOLEAN NOT NULL DEFAULT FALSE,
  scored_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, season, round)
);
CREATE INDEX IF NOT EXISTS race_scores_user_idx ON race_scores(user_id);
CREATE INDEX IF NOT EXISTS race_scores_race_idx ON race_scores(season, round);

-- marca qué carreras ya fueron puntuadas para que el job sea idempotente
CREATE TABLE IF NOT EXISTS scored_races (
  season    INTEGER NOT NULL,
  round     INTEGER NOT NULL,
  scored_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (season, round)
);
