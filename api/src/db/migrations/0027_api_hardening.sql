ALTER TABLE trips
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE trip_participants
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE chat_key_versions
  ADD COLUMN IF NOT EXISTS created_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rotated_from_version integer,
  ADD COLUMN IF NOT EXISTS activated_at timestamptz,
  ADD COLUMN IF NOT EXISTS retired_at timestamptz;

UPDATE chat_key_versions
SET activated_at = COALESCE(activated_at, created_at)
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS trips_active_departure_idx
  ON trips(status, departure_at)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS bookings_active_trip_status_idx
  ON bookings(trip_id, status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS trip_participants_active_trip_status_idx
  ON trip_participants(trip_id, status)
  WHERE deleted_at IS NULL;

DO $$ BEGIN
  ALTER TABLE user_rating_stats
    ADD CONSTRAINT user_rating_stats_average_score_range
    CHECK (average_score >= 0 AND average_score <= 5);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE user_rating_stats
    ADD CONSTRAINT user_rating_stats_ratings_count_non_negative
    CHECK (ratings_count >= 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE user_rating_stats
    ADD CONSTRAINT user_rating_stats_comments_count_non_negative
    CHECK (comments_count >= 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE external_user_reviews
    ADD CONSTRAINT external_user_reviews_score_range
    CHECK (score BETWEEN 1 AND 5);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
