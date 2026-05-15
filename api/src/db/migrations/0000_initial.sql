CREATE EXTENSION IF NOT EXISTS postgis;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM (
    'unverified',
    'email_verified',
    'phone_verified',
    'dni_pending',
    'dni_verified',
    'rejected'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('mercado_pago', 'stripe', 'manual_transfer');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(120) NOT NULL,
  email varchar(120) NOT NULL UNIQUE,
  dni varchar(32),
  trust_score integer NOT NULL DEFAULT 0,
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  driver_user_id uuid NOT NULL REFERENCES users(id),
  origin_city varchar(80) NOT NULL,
  destination_city varchar(80) NOT NULL,
  origin_geom geography(Point,4326) NOT NULL,
  destination_geom geography(Point,4326) NOT NULL,
  departure_at timestamptz NOT NULL,
  available_seats integer NOT NULL DEFAULT 1,
  seat_price_ars_cents integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rides_origin_geom_idx ON rides USING GIST (origin_geom);
CREATE INDEX IF NOT EXISTS rides_destination_geom_idx ON rides USING GIST (destination_geom);
