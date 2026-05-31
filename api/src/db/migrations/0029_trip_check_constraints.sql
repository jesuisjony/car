-- Align DB enforcement with Drizzle schema checks added in api hardening.

DO $$ BEGIN
  ALTER TABLE trips
    ADD CONSTRAINT trips_route_distance_meters_non_negative
    CHECK (route_distance_meters >= 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE trips
    ADD CONSTRAINT trips_route_duration_seconds_non_negative
    CHECK (route_duration_seconds >= 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE trips
    ADD CONSTRAINT trips_available_seats_positive
    CHECK (available_seats > 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE trips
    ADD CONSTRAINT trips_seat_price_ars_cents_positive
    CHECK (seat_price_ars_cents > 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE trip_participants
    ADD CONSTRAINT trip_participants_seats_reserved_positive
    CHECK (seats_reserved > 0);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE trip_reviews
    ADD CONSTRAINT trip_reviews_score_range
    CHECK (score BETWEEN 1 AND 5);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  ALTER TABLE trip_reviews
    ADD CONSTRAINT trip_reviews_no_self_review
    CHECK (author_user_id <> subject_user_id);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;
