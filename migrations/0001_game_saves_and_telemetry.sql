-- Case Fracture (裂痕档案) — D1 Migration 0001
-- Minimal isolated schema for Task 16 (Aeris-backed cloud saves) & Task 21-B (anonymous telemetry).
--
-- Security & Privacy Boundaries:
-- 1. NO independent password table, NO profile/wallet/billing tables.
-- 2. game_sessions stores ONLY SHA-256 hashes of opaque session tokens.
-- 3. game_saves is strictly keyed by server-verified (account_id, case_id) and holds ONLY
--    minimized progress identifiers (zero PII, zero evidence prose, zero credentials).
-- 4. telemetry_events is strictly decoupled from game_sessions and game_saves
--    (no account_id, no session_id FK, no IP, no user agent, no testimony prose).

CREATE TABLE IF NOT EXISTS game_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  display_hint TEXT NOT NULL,
  aeris_grant TEXT,
  auth_kind TEXT NOT NULL CHECK (auth_kind IN ('existing_login', 'new_registration', 'unverified')),
  created_at TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_account ON game_sessions (account_id);
CREATE INDEX IF NOT EXISTS idx_game_sessions_expires ON game_sessions (expires_at);

CREATE TABLE IF NOT EXISTS game_saves (
  account_id TEXT NOT NULL,
  case_id TEXT NOT NULL,
  content_version TEXT NOT NULL,
  locale TEXT NOT NULL CHECK (locale IN ('zh-CN', 'en-US')),
  stage TEXT NOT NULL,
  unlocked_evidence_ids_json TEXT NOT NULL,
  resolved_trigger_ids_json TEXT NOT NULL,
  hint_level_by_stage_json TEXT NOT NULL,
  ending_id TEXT,
  revision INTEGER NOT NULL CHECK (revision >= 1),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (account_id, case_id)
);

CREATE TABLE IF NOT EXISTS telemetry_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_name TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  session_key TEXT NOT NULL,
  stage_code TEXT,
  rule_code TEXT,
  ending_code TEXT,
  outcome TEXT,
  auth_kind TEXT,
  action_kind TEXT,
  hint_tier INTEGER,
  elapsed_ms INTEGER,
  is_test INTEGER NOT NULL DEFAULT 0 CHECK (is_test IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_telemetry_events_time ON telemetry_events (occurred_at);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_name_time ON telemetry_events (event_name, occurred_at);
CREATE INDEX IF NOT EXISTS idx_telemetry_events_session ON telemetry_events (session_key);

CREATE TABLE IF NOT EXISTS telemetry_dedupe (
  dedupe_key TEXT PRIMARY KEY,
  event_name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telemetry_dedupe_created ON telemetry_dedupe (created_at);
