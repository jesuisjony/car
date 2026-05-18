CREATE TABLE IF NOT EXISTS driver_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  default_luggage_small_count integer NOT NULL DEFAULT 0,
  default_luggage_medium_count integer NOT NULL DEFAULT 0,
  default_luggage_large_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT driver_preferences_user_unique UNIQUE (user_id)
);

ALTER TABLE rides
  ADD COLUMN IF NOT EXISTS luggage_small_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS luggage_medium_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS luggage_large_count integer NOT NULL DEFAULT 0;