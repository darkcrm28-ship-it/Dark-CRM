CREATE TABLE IF NOT EXISTS finishing_jobs (
  id TEXT PRIMARY KEY NOT NULL, member_id TEXT NOT NULL, title TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS finishing_jobs_member ON finishing_jobs(member_id, created_at);
CREATE TABLE IF NOT EXISTS finishing_updates (
  id TEXT PRIMARY KEY NOT NULL, job_id TEXT NOT NULL REFERENCES finishing_jobs(id),
  stage TEXT NOT NULL, note TEXT NOT NULL, progress INTEGER NOT NULL CHECK(progress BETWEEN 0 AND 100),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS finishing_updates_job ON finishing_updates(job_id, created_at);
