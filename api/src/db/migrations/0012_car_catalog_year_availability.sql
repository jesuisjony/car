CREATE TABLE IF NOT EXISTS car_model_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id uuid NOT NULL REFERENCES car_models(id) ON DELETE CASCADE,
  year integer NOT NULL CHECK (year BETWEEN 1886 AND 2100),
  source car_catalog_source NOT NULL DEFAULT 'api_ninjas',
  imported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS car_model_years_year_idx
  ON car_model_years(year);

CREATE UNIQUE INDEX IF NOT EXISTS car_model_years_model_id_year_unique
  ON car_model_years(model_id, year);

INSERT INTO car_model_years (model_id, year, source, imported_at, updated_at)
SELECT id, source_year, source, imported_at, updated_at
FROM car_models
WHERE source_year IS NOT NULL
ON CONFLICT (model_id, year) DO UPDATE
SET
  source = excluded.source,
  imported_at = excluded.imported_at,
  updated_at = excluded.updated_at;
