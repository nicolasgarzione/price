CREATE TABLE IF NOT EXISTS players (key TEXT PRIMARY KEY, name TEXT NOT NULL, token TEXT NOT NULL, created INTEGER NOT NULL);
-- One row per player per puzzle: their first finished run ever, because after that they have seen the prices.
-- day is the date on the player's phone when they started, and is what the daily board goes by.
CREATE TABLE IF NOT EXISTS runs (key TEXT NOT NULL, puzzle TEXT NOT NULL, day TEXT NOT NULL, total INTEGER NOT NULL,
  guesses TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (key, puzzle));
CREATE INDEX IF NOT EXISTS by_day ON runs (day, puzzle, total DESC, created);
-- Browsers blocked from the leaderboard by hand.
CREATE TABLE IF NOT EXISTS blocked (id TEXT PRIMARY KEY, created INTEGER NOT NULL);
