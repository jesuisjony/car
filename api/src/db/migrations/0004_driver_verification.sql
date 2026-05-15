DO $$ BEGIN
  ALTER TYPE verification_provider ADD VALUE IF NOT EXISTS 'manual';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE verification_level AS ENUM (
    'unverified',
    'identity_verified',
    'driver_license_verified'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE verification_purpose AS ENUM (
    'onboarding_identity',
    'onboarding_driver_license',
    'driver_upgrade'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE verification_outcome_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'requires_review',
    'expired'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE driver_document_type AS ENUM ('argentina_driver_license');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE driver_document_status AS ENUM (
    'pending',
    'approved',
    'rejected',
    'requires_review',
    'expired'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS verification_level verification_level NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS country_code varchar(2),
  ADD COLUMN IF NOT EXISTS declared_has_argentine_license boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS driver_license_issuer_country varchar(2),
  ADD COLUMN IF NOT EXISTS driver_license_number varchar(64),
  ADD COLUMN IF NOT EXISTS driver_license_category varchar(32),
  ADD COLUMN IF NOT EXISTS driver_license_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS driver_license_verified_at timestamptz;

CREATE TABLE IF NOT EXISTS user_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider verification_provider NOT NULL DEFAULT 'didit',
  purpose verification_purpose NOT NULL,
  target_level verification_level NOT NULL,
  achieved_level verification_level NOT NULL DEFAULT 'unverified',
  status verification_outcome_status NOT NULL DEFAULT 'pending',
  verification_session_id uuid REFERENCES verification_sessions(id) ON DELETE SET NULL,
  manual_verification_id uuid REFERENCES manual_verifications(id) ON DELETE SET NULL,
  country_code varchar(2),
  notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_verifications_user_id_created_at_idx
  ON user_verifications(user_id, created_at);

CREATE INDEX IF NOT EXISTS user_verifications_user_id_status_idx
  ON user_verifications(user_id, status);

CREATE INDEX IF NOT EXISTS user_verifications_session_id_idx
  ON user_verifications(verification_session_id);

CREATE TABLE IF NOT EXISTS driver_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_verification_id uuid REFERENCES user_verifications(id) ON DELETE SET NULL,
  document_type driver_document_type NOT NULL DEFAULT 'argentina_driver_license',
  status driver_document_status NOT NULL DEFAULT 'pending',
  issuing_country varchar(2) NOT NULL,
  license_number varchar(64),
  license_category varchar(32),
  expires_at timestamptz,
  front_evidence_url text,
  back_evidence_url text,
  selfie_evidence_url text,
  provider_document_id varchar(120),
  provider_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  rejection_reason text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS driver_documents_user_id_type_created_at_idx
  ON driver_documents(user_id, document_type, created_at);

CREATE INDEX IF NOT EXISTS driver_documents_user_id_status_idx
  ON driver_documents(user_id, status);
