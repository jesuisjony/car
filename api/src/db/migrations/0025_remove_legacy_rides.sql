ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_ride_id_rides_id_fk;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS trip_id uuid;

CREATE OR REPLACE FUNCTION normalize_legacy_trip_city(value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT trim(regexp_replace(lower(coalesce(value, '')), '[^[:alnum:]]+', ' ', 'g'));
$$;

UPDATE bookings b
SET trip_id = t.id
FROM rides r
INNER JOIN trips t
  ON t.driver_user_id = r.driver_user_id
  AND t.departure_at = r.departure_at
  AND (
    t.pickup_point_name = r.origin_city
    OR normalize_legacy_trip_city(t.pickup_point_name) = normalize_legacy_trip_city(r.origin_city)
  )
  AND (
    t.dropoff_point_name = r.destination_city
    OR normalize_legacy_trip_city(t.dropoff_point_name) = normalize_legacy_trip_city(r.destination_city)
  )
WHERE b.ride_id = r.id
  AND b.trip_id IS NULL;

CREATE TABLE IF NOT EXISTS legacy_bookings_trip_migration_failures (
  id uuid PRIMARY KEY,
  booking_snapshot jsonb NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO legacy_bookings_trip_migration_failures (id, booking_snapshot, reason)
SELECT b.id, to_jsonb(b), 'No matching trip found for legacy ride_id'
FROM bookings b
WHERE b.trip_id IS NULL
ON CONFLICT (id) DO UPDATE
SET booking_snapshot = EXCLUDED.booking_snapshot,
    reason = EXCLUDED.reason,
    created_at = now();

DO $$
DECLARE
  unmatched_booking_count integer;
BEGIN
  SELECT count(*)
  INTO unmatched_booking_count
  FROM bookings
  WHERE trip_id IS NULL;

  IF unmatched_booking_count > 0 THEN
    RAISE EXCEPTION
      'Cannot remove legacy rides: % bookings could not be mapped to trips. See legacy_bookings_trip_migration_failures.',
      unmatched_booking_count;
  END IF;
END $$;

ALTER TABLE bookings
  ALTER COLUMN trip_id SET NOT NULL;

ALTER TABLE bookings
  DROP COLUMN IF EXISTS ride_id;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_trip_id_trips_id_fk
  FOREIGN KEY (trip_id) REFERENCES trips(id);

DROP FUNCTION IF EXISTS normalize_legacy_trip_city(text);

DROP TABLE IF EXISTS rides;
