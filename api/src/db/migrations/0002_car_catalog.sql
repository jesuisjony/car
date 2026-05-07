DO $$ BEGIN
  CREATE TYPE car_catalog_source AS ENUM ('api_ninjas');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS car_makes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL,
  normalized_name varchar(120) NOT NULL,
  source car_catalog_source NOT NULL DEFAULT 'api_ninjas',
  source_year integer,
  imported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS car_makes_normalized_name_unique
  ON car_makes(normalized_name);

CREATE TABLE IF NOT EXISTS car_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  make_id uuid NOT NULL REFERENCES car_makes(id) ON DELETE CASCADE,
  name varchar(120) NOT NULL,
  normalized_name varchar(120) NOT NULL,
  source car_catalog_source NOT NULL DEFAULT 'api_ninjas',
  source_year integer,
  imported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS car_models_make_id_idx
  ON car_models(make_id);

CREATE UNIQUE INDEX IF NOT EXISTS car_models_make_id_normalized_name_unique
  ON car_models(make_id, normalized_name);
