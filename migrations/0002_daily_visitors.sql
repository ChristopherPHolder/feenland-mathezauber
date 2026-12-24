-- Counting each device once a day for the usage statistics (docs/analytics.md, "Unique visitors").
-- Holds today only: when the first visitor of a new day comes, the days before are deleted.
-- Days are calendar days in Europe/Vienna, YYYY-MM-DD.

-- The day's random key. Without it no hash can be worked out again, not even by us.
CREATE TABLE visitor_key (
  day TEXT NOT NULL PRIMARY KEY,
  key TEXT NOT NULL
);

-- SHA-256 of the key, the network address and the browser: seen today, or not yet.
CREATE TABLE visitor_seen (
  day TEXT NOT NULL,
  hash TEXT NOT NULL,
  PRIMARY KEY (day, hash)
) WITHOUT ROWID;
