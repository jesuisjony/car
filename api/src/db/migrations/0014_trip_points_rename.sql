DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'meeting_city_id'
  ) THEN
    ALTER TABLE trips RENAME COLUMN meeting_city_id TO pickup_city_id;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'meeting_point_name'
  ) THEN
    ALTER TABLE trips RENAME COLUMN meeting_point_name TO pickup_point_name;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'meeting_point_latitude'
  ) THEN
    ALTER TABLE trips RENAME COLUMN meeting_point_latitude TO pickup_point_latitude;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'meeting_point_longitude'
  ) THEN
    ALTER TABLE trips RENAME COLUMN meeting_point_longitude TO pickup_point_longitude;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'meeting_point_geom'
  ) THEN
    ALTER TABLE trips RENAME COLUMN meeting_point_geom TO pickup_point_geom;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'destination_name'
  ) THEN
    ALTER TABLE trips RENAME COLUMN destination_name TO dropoff_point_name;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'destination_latitude'
  ) THEN
    ALTER TABLE trips RENAME COLUMN destination_latitude TO dropoff_point_latitude;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'destination_longitude'
  ) THEN
    ALTER TABLE trips RENAME COLUMN destination_longitude TO dropoff_point_longitude;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'trips'
      AND column_name = 'destination_geom'
  ) THEN
    ALTER TABLE trips RENAME COLUMN destination_geom TO dropoff_point_geom;
  END IF;
END $$;

DROP INDEX IF EXISTS trips_meeting_point_idx;
DROP INDEX IF EXISTS trips_destination_idx;

CREATE INDEX IF NOT EXISTS trips_pickup_point_idx
  ON trips USING GIST (pickup_point_geom);

CREATE INDEX IF NOT EXISTS trips_dropoff_point_idx
  ON trips USING GIST (dropoff_point_geom);

DROP INDEX IF EXISTS trips_exact_city_departure_idx;

CREATE INDEX IF NOT EXISTS trips_exact_city_departure_idx
  ON trips (pickup_city_id, destination_city_id, departure_at);