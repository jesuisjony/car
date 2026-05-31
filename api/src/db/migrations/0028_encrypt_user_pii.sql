ALTER TABLE users
  ADD COLUMN IF NOT EXISTS phone_number_encrypted text,
  ADD COLUMN IF NOT EXISTS phone_number_hash varchar(64),
  ADD COLUMN IF NOT EXISTS dni_encrypted text,
  ADD COLUMN IF NOT EXISTS dni_hash varchar(64),
  ADD COLUMN IF NOT EXISTS driver_license_number_encrypted text,
  ADD COLUMN IF NOT EXISTS driver_license_number_hash varchar(64);

CREATE INDEX IF NOT EXISTS users_phone_number_hash_idx
  ON users(phone_number_hash)
  WHERE phone_number_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS users_dni_hash_idx
  ON users(dni_hash)
  WHERE dni_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS users_driver_license_number_hash_idx
  ON users(driver_license_number_hash)
  WHERE driver_license_number_hash IS NOT NULL;

ALTER TABLE driver_documents
  ADD COLUMN IF NOT EXISTS license_number_encrypted text,
  ADD COLUMN IF NOT EXISTS license_number_hash varchar(64);

CREATE INDEX IF NOT EXISTS driver_documents_license_number_hash_idx
  ON driver_documents(license_number_hash)
  WHERE license_number_hash IS NOT NULL;
