-- Life OS notes metadata (apply after Postgres is up)
-- psql "$DATABASE_URL" -f lib/db/postgres/schema.sql

CREATE TABLE IF NOT EXISTS notes (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  file_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS notes_updated_at_idx ON notes (updated_at DESC);

-- Full-text search support
ALTER TABLE notes ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(file_path, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS notes_search_idx ON notes USING GIN (search_vector);

-- Notify Postgres to rebuild the vector for existing rows
-- (safe to run repeatedly)
UPDATE notes SET search_vector = to_tsvector('english', coalesce(title, '') || ' ' || coalesce(file_path, ''))
WHERE search_vector IS NULL;

-- Habits
CREATE TABLE IF NOT EXISTS habits (
  slug          TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  description   TEXT DEFAULT '',
  frequency     TEXT NOT NULL DEFAULT 'daily',
  target        INTEGER NOT NULL DEFAULT 1,
  icon          TEXT DEFAULT '📝',
  color         TEXT DEFAULT '#8B5CF6',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id            SERIAL PRIMARY KEY,
  habit_slug    TEXT NOT NULL REFERENCES habits(slug) ON DELETE CASCADE,
  log_date      DATE NOT NULL DEFAULT CURRENT_DATE,
  completed     BOOLEAN NOT NULL DEFAULT TRUE,
  count         INTEGER NOT NULL DEFAULT 1,
  note          TEXT DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(habit_slug, log_date)
);

CREATE INDEX IF NOT EXISTS habit_logs_date_idx ON habit_logs (log_date DESC);
CREATE INDEX IF NOT EXISTS habit_logs_slug_idx ON habit_logs (habit_slug);

-- Flashcards (SM-2 SRS)
CREATE TABLE IF NOT EXISTS flashcards (
    id UUID PRIMARY KEY,
    deck TEXT NOT NULL DEFAULT 'default',
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due DATE NOT NULL DEFAULT CURRENT_DATE,
    interval INTEGER NOT NULL DEFAULT 0,
    ease REAL NOT NULL DEFAULT 2.5,
    reps INTEGER NOT NULL DEFAULT 0
);

-- Flashcard review history (optional but useful for analytics)
CREATE TABLE IF NOT EXISTS flashcard_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id UUID NOT NULL REFERENCES flashcards(id) ON DELETE CASCADE,
    quality INTEGER NOT NULL CHECK (quality >= 0 AND quality <= 5),
    reviewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add mood column to habit_logs
ALTER TABLE habit_logs ADD COLUMN IF NOT EXISTS mood INTEGER CHECK (mood >= 1 AND mood <= 10);
