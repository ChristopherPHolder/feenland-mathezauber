-- Accounts (issue #514, docs/architecture/accounts.md).
-- Apply with: wrangler d1 migrations apply fun-math-accounts --local | --remote

-- Better Auth's own tables (better-auth 1.7, email + password, database rate limits).
-- Generated with getMigrations from better-auth/db/migration; keep in step when plugins change.
CREATE TABLE "user" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "emailVerified" INTEGER NOT NULL,
  "image" TEXT,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE "session" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "expiresAt" DATE NOT NULL,
  "token" TEXT NOT NULL UNIQUE,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE
);

CREATE TABLE "account" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" DATE,
  "refreshTokenExpiresAt" DATE,
  "scope" TEXT,
  "password" TEXT,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE "verification" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "identifier" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "expiresAt" DATE NOT NULL,
  "createdAt" DATE NOT NULL,
  "updatedAt" DATE NOT NULL
);

CREATE TABLE "rateLimit" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "key" TEXT NOT NULL UNIQUE,
  "count" INTEGER NOT NULL,
  "lastRequest" BIGINT NOT NULL
);

CREATE INDEX "session_userId_idx" ON "session" ("userId");
CREATE INDEX "account_userId_idx" ON "account" ("userId");
CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier");

-- Players. Times are milliseconds since 1970 (UTC).
-- A child belongs to groups; an adult player is a grown-up's own profile and is in no group.
CREATE TABLE player (
  id TEXT NOT NULL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('child', 'adult')),
  owner_user_id TEXT REFERENCES "user" ("id") ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 30),
  username TEXT UNIQUE,
  age INTEGER CHECK (age BETWEEN 4 AND 11),
  gender TEXT CHECK (gender IN ('girl', 'boy')),
  colour TEXT CHECK (colour IN ('red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink')),
  read_aloud INTEGER NOT NULL DEFAULT 1,
  birth_month INTEGER CHECK (birth_month BETWEEN 1 AND 12),
  class_year INTEGER CHECK (class_year BETWEEN 1 AND 4),
  avatar TEXT CHECK (avatar IS NULL OR length(avatar) <= 1024),
  picture_hash TEXT,
  -- The last save revision handed out; save_doc.rev values come from here.
  save_rev INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  last_played_at INTEGER,
  CHECK ((kind = 'child') = (owner_user_id IS NULL)),
  CHECK (kind = 'adult' OR username IS NOT NULL)
);
CREATE UNIQUE INDEX player_owner_idx ON player (owner_user_id) WHERE owner_user_id IS NOT NULL;

CREATE TABLE play_group (
  id TEXT NOT NULL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('family', 'classroom')),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
  created_at INTEGER NOT NULL
);

CREATE TABLE group_owner (
  group_id TEXT NOT NULL REFERENCES play_group (id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'co-owner')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX group_owner_user_idx ON group_owner (user_id);

CREATE TABLE group_member (
  group_id TEXT NOT NULL REFERENCES play_group (id) ON DELETE CASCADE,
  player_id TEXT NOT NULL REFERENCES player (id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (group_id, player_id)
);
CREATE INDEX group_member_player_idx ON group_member (player_id);

-- A player's bearer tokens, stored only as SHA-256 hashes (hex). `id` is a public handle for
-- listing and revoking. kind 'player': the child signed in; 'device': a grown-up or a pairing
-- code signed this device in.
CREATE TABLE player_token (
  hash TEXT NOT NULL PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  player_id TEXT NOT NULL REFERENCES player (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('player', 'device')),
  label TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX player_token_player_idx ON player_token (player_id);

-- Classroom devices: may read one group's roster, nothing else.
CREATE TABLE device_token (
  id TEXT NOT NULL PRIMARY KEY,
  hash TEXT NOT NULL UNIQUE,
  group_id TEXT NOT NULL REFERENCES play_group (id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT '',
  created_by TEXT REFERENCES "user" ("id") ON DELETE SET NULL,
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER
);
CREATE INDEX device_token_group_idx ON device_token (group_id);

-- 6-digit codes that connect another device to one player. Single use, 10 minutes.
CREATE TABLE pairing_code (
  code TEXT NOT NULL PRIMARY KEY,
  player_id TEXT NOT NULL REFERENCES player (id) ON DELETE CASCADE,
  created_by TEXT REFERENCES "user" ("id") ON DELETE SET NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

-- Codes that make another grown-up a co-owner of a group. Single use, 7 days.
CREATE TABLE group_invite (
  code TEXT NOT NULL PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES play_group (id) ON DELETE CASCADE,
  created_by TEXT REFERENCES "user" ("id") ON DELETE SET NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

-- Synced saves: one row per player and storage key. `value` NULL means the key was removed.
CREATE TABLE save_doc (
  player_id TEXT NOT NULL REFERENCES player (id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT CHECK (value IS NULL OR length(CAST(value AS BLOB)) <= 262144),
  rev INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (player_id, key)
);
CREATE INDEX save_doc_rev_idx ON save_doc (player_id, rev);

-- Play history: one row per finished round. A resent round is ignored (unique index).
CREATE TABLE play_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL REFERENCES player (id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  level TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  seconds INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  mistakes INTEGER NOT NULL,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 0 AND 3)
);
CREATE UNIQUE INDEX play_event_round_idx ON play_event (player_id, started_at, game, level);

-- Failed picture-password and pairing-code logins, for the lockout. `key` is `user:<username>`
-- or `code:<sha-256 of the client IP>`.
CREATE TABLE login_attempt (
  key TEXT NOT NULL PRIMARY KEY,
  failures INTEGER NOT NULL,
  locked_until INTEGER,
  updated_at INTEGER NOT NULL
);
