DO $$ BEGIN
  CREATE TYPE trip_participant_role AS ENUM ('driver', 'passenger');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE trip_participant_status AS ENUM (
    'requested',
    'confirmed',
    'completed',
    'cancelled',
    'no_show'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE trip_review_visibility_status AS ENUM ('public', 'hidden');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE trip_review_moderation_status AS ENUM (
    'clean',
    'reported',
    'under_review',
    'removed'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS trip_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role trip_participant_role NOT NULL,
  status trip_participant_status NOT NULL DEFAULT 'requested',
  seats_reserved integer NOT NULL DEFAULT 1 CHECK (seats_reserved > 0),
  requested_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trip_participants_trip_user_unique UNIQUE (trip_id, user_id)
);

CREATE INDEX IF NOT EXISTS trip_participants_trip_role_idx
  ON trip_participants (trip_id, role);

CREATE INDEX IF NOT EXISTS trip_participants_user_status_idx
  ON trip_participants (user_id, status);

CREATE TABLE IF NOT EXISTS trip_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_role trip_participant_role NOT NULL,
  subject_role trip_participant_role NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 1 AND 5),
  comment text,
  is_edited boolean NOT NULL DEFAULT false,
  editable_until timestamptz NOT NULL,
  visibility_status trip_review_visibility_status NOT NULL DEFAULT 'public',
  moderation_status trip_review_moderation_status NOT NULL DEFAULT 'clean',
  excluded_from_aggregates boolean NOT NULL DEFAULT false,
  reported_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trip_reviews_trip_author_subject_unique UNIQUE (trip_id, author_user_id, subject_user_id),
  CONSTRAINT trip_reviews_no_self_review CHECK (author_user_id <> subject_user_id)
);

CREATE INDEX IF NOT EXISTS trip_reviews_subject_created_at_idx
  ON trip_reviews (subject_user_id, created_at);

CREATE INDEX IF NOT EXISTS trip_reviews_trip_created_at_idx
  ON trip_reviews (trip_id, created_at);

CREATE TABLE IF NOT EXISTS user_rating_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  received_role trip_participant_role NOT NULL,
  average_score double precision NOT NULL DEFAULT 0,
  ratings_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT user_rating_stats_user_role_unique UNIQUE (user_id, received_role)
);

CREATE INDEX IF NOT EXISTS user_rating_stats_user_idx
  ON user_rating_stats (user_id);
