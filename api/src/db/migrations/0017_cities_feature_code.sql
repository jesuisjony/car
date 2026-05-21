ALTER TABLE cities
  ADD COLUMN IF NOT EXISTS feature_code varchar(10);

CREATE INDEX IF NOT EXISTS cities_feature_code_idx
  ON cities (feature_code);
