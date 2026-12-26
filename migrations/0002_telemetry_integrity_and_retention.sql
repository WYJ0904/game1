-- Case Fracture (裂痕档案) — D1 Migration 0002
-- Telemetry authenticity (server-verified conversion source), hashed rate-limit windows,
-- and retention cleanup indexes.

ALTER TABLE telemetry_events
  ADD COLUMN event_source TEXT NOT NULL DEFAULT 'client' CHECK (event_source IN ('client', 'server'));

CREATE INDEX IF NOT EXISTS idx_telemetry_events_source_name
  ON telemetry_events (event_source, event_name, occurred_at);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket_key TEXT PRIMARY KEY,
  count INTEGER NOT NULL CHECK (count >= 1),
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_expires ON rate_limits (expires_at);
