-- Bookly PostgreSQL schema for initializing a new database.
CREATE TABLE IF NOT EXISTS app_users (
 id UUID PRIMARY KEY,
 email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL,
 email_verified_at TIMESTAMPTZ,
 session_version INTEGER NOT NULL DEFAULT 0,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS auth_tokens (
 id UUID PRIMARY KEY,
 user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK (kind IN ('verify','reset')),
 token_hash TEXT NOT NULL UNIQUE,
 expires_at TIMESTAMPTZ NOT NULL,
 consumed_at TIMESTAMPTZ,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS auth_tokens_user_idx ON auth_tokens(user_id,kind);
CREATE TABLE IF NOT EXISTS books (
 id UUID PRIMARY KEY,
 user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
 title TEXT NOT NULL,
 authors TEXT[] NOT NULL DEFAULT '{}',
 publisher TEXT NOT NULL DEFAULT '',
 isbn TEXT NOT NULL DEFAULT '',
 datetime TEXT NOT NULL DEFAULT '',
 thumbnail TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL CHECK (status IN ('WISH','READING','DONE')),
 rating INTEGER NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
 rating_value NUMERIC(3,1),
 memo TEXT NOT NULL DEFAULT '',
 short_review TEXT,
 quote TEXT,
 progress NUMERIC(5,4) CHECK (progress BETWEEN 0 AND 1),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 reading_started_at TIMESTAMPTZ,
 reading_finished_at TIMESTAMPTZ,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS books_user_status_idx ON books(user_id,status,created_at DESC);
