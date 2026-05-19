CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

DO $$ BEGIN
  CREATE TYPE trip_status AS ENUM ('draft', 'published', 'full', 'cancelled', 'completed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code varchar(2) NOT NULL,
  admin1_code varchar(32),
  admin1_name varchar(120),
  name varchar(120) NOT NULL,
  slug varchar(160) NOT NULL,
  search_name varchar(160) NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  center geography(Point,4326) NOT NULL,
  population integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS cities_country_admin_slug_unique
  ON cities (country_code, admin1_code, slug);

CREATE INDEX IF NOT EXISTS cities_search_name_trgm_idx
  ON cities USING GIN (search_name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS cities_center_idx
  ON cities USING GIST (center);

CREATE INDEX IF NOT EXISTS cities_country_population_idx
  ON cities (country_code, population);

CREATE TABLE IF NOT EXISTS trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_user_id uuid NOT NULL REFERENCES users(id),
  status trip_status NOT NULL DEFAULT 'published',
  pickup_city_id uuid REFERENCES cities(id),
  destination_city_id uuid REFERENCES cities(id),
  pickup_point_name varchar(160) NOT NULL,
  pickup_point_latitude double precision NOT NULL,
  pickup_point_longitude double precision NOT NULL,
  pickup_point_geom geography(Point,4326) NOT NULL,
  dropoff_point_name varchar(160) NOT NULL,
  dropoff_point_latitude double precision NOT NULL,
  dropoff_point_longitude double precision NOT NULL,
  dropoff_point_geom geography(Point,4326) NOT NULL,
  route_geom geometry(LineString,4326) NOT NULL,
  route_polyline text NOT NULL,
  route_distance_meters integer NOT NULL CHECK (route_distance_meters >= 0),
  route_duration_seconds integer NOT NULL CHECK (route_duration_seconds >= 0),
  departure_at timestamptz NOT NULL,
  available_seats integer NOT NULL DEFAULT 1 CHECK (available_seats > 0),
  seat_price_ars_cents integer NOT NULL CHECK (seat_price_ars_cents > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS trips_status_departure_idx
  ON trips (status, departure_at);

CREATE INDEX IF NOT EXISTS trips_exact_city_departure_idx
  ON trips (pickup_city_id, destination_city_id, departure_at);

CREATE INDEX IF NOT EXISTS trips_pickup_point_idx
  ON trips USING GIST (pickup_point_geom);

CREATE INDEX IF NOT EXISTS trips_dropoff_point_idx
  ON trips USING GIST (dropoff_point_geom);

CREATE INDEX IF NOT EXISTS trips_route_idx
  ON trips USING GIST (route_geom);