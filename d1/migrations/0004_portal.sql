CREATE TABLE IF NOT EXISTS portal_members (
  id TEXT PRIMARY KEY NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  alerts_since TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS portal_choices (
  member_id TEXT NOT NULL REFERENCES portal_members(id), kind TEXT NOT NULL, value TEXT NOT NULL,
  PRIMARY KEY(member_id,kind,value)
);
CREATE TABLE IF NOT EXISTS portal_attempts (
  id INTEGER PRIMARY KEY, email TEXT NOT NULL, ip TEXT NOT NULL, time INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS portal_attempt_time ON portal_attempts(time);
CREATE TABLE IF NOT EXISTS portal_devices (
  endpoint TEXT PRIMARY KEY NOT NULL, member_id TEXT NOT NULL REFERENCES portal_members(id),
  p256dh TEXT NOT NULL, auth TEXT NOT NULL, since TEXT NOT NULL, next_check INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS portal_devices_due ON portal_devices(next_check);
