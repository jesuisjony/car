ALTER TABLE driver_preferences
  ADD COLUMN IF NOT EXISTS default_smoking_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS default_children_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS default_pets_allowed boolean NOT NULL DEFAULT true;

ALTER TABLE rides
  ADD COLUMN IF NOT EXISTS smoking_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS children_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS pets_allowed boolean NOT NULL DEFAULT true;

ALTER TABLE trips
  ADD COLUMN IF NOT EXISTS smoking_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS children_allowed boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS pets_allowed boolean NOT NULL DEFAULT true;
