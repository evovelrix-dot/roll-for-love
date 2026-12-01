-- Roll for Love leaderboard (Cloudflare D1). Run once in the D1 console.
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  rolls INTEGER NOT NULL DEFAULT 0,
  luck REAL NOT NULL DEFAULT 1,
  best TEXT NOT NULL DEFAULT 'alone',
  best_o REAL NOT NULL DEFAULT 1,
  won INTEGER NOT NULL DEFAULT 0,
  won_tp INTEGER,
  tp INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  flagged INTEGER NOT NULL DEFAULT 0,
  flag_why TEXT,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rolls ON players(flagged, hidden, rolls DESC);
CREATE INDEX IF NOT EXISTS idx_best ON players(flagged, hidden, best_o DESC);
CREATE INDEX IF NOT EXISTS idx_won ON players(flagged, hidden, won, won_tp);
CREATE TABLE IF NOT EXISTS regs (ip_hash TEXT NOT NULL, t INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_regs ON regs(ip_hash, t);
