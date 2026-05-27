-- Add preferred language for multi-language support (es-AR default for Argentina-first).
-- Safe to re-run thanks to IF NOT EXISTS.

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS preferred_language varchar(10) NOT NULL DEFAULT 'es-AR';

-- Optional: backfill existing users (harmless if already set)
-- UPDATE users SET preferred_language = 'es-AR' WHERE preferred_language IS NULL;
