-- Accounts, sessions, saved items, the waiting list and the free prompt counter.
-- npx wrangler d1 migrations apply DB --local   (or --remote)

-- An email is only stored once Google or GitHub says it is verified.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT COLLATE NOCASE UNIQUE,
  name TEXT,
  avatar TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- One person can sign in with both Google and GitHub.
CREATE TABLE identities (
  provider TEXT NOT NULL CHECK (provider IN ('google', 'github')),
  subject TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (provider, subject)
) WITHOUT ROWID;
CREATE INDEX identities_user ON identities (user_id);

-- The id is a hash of the cookie, so a copy of this table cannot be used to sign in.
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  expires_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expires ON sessions (expires_at);

CREATE TABLE bookmarks (
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('components', 'templates', 'backgrounds', 'loaders', 'design')),
  slug TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  PRIMARY KEY (user_id, kind, slug)
) WITHOUT ROWID;

CREATE TABLE waitlist (
  email TEXT PRIMARY KEY COLLATE NOCASE,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
) WITHOUT ROWID;

-- The id is a keyed hash of the visitor's network, never the address itself.
CREATE TABLE prompt_usage (
  id TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) WITHOUT ROWID;
