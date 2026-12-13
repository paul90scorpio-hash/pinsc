-- PinSC reports table (Neon Postgres)
CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  service TEXT NOT NULL CHECK (service IN ('water', 'electricity', 'traffic', 'potholes')),
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('street', 'residence')),
  grade SMALLINT NOT NULL CHECK (grade BETWEEN 1 AND 5),
  note TEXT,
  photo_url TEXT,
  contact JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  repost_of TEXT
);

CREATE INDEX IF NOT EXISTS reports_service_created_idx
  ON reports (service, created_at DESC);

CREATE INDEX IF NOT EXISTS reports_lat_lng_idx
  ON reports (lat, lng);

-- Abuse / fraud audit (IP + time of key actions)
CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  event TEXT NOT NULL,
  ip TEXT NOT NULL,
  user_agent TEXT,
  path TEXT,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_log_created_idx
  ON audit_log (created_at DESC);

CREATE INDEX IF NOT EXISTS audit_log_ip_created_idx
  ON audit_log (ip, created_at DESC);
