DO $$ BEGIN
  CREATE TYPE verification_provider AS ENUM ('didit');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS verification_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id),
  provider verification_provider NOT NULL DEFAULT 'didit',
  provider_session_id uuid NOT NULL UNIQUE,
  provider_session_number integer,
  provider_status varchar(40) NOT NULL,
  local_status verification_status NOT NULL DEFAULT 'dni_pending',
  workflow_id varchar(120) NOT NULL,
  callback_url text,
  verification_url text NOT NULL,
  session_token text NOT NULL,
  vendor_data varchar(120),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  decision jsonb NOT NULL DEFAULT '{}'::jsonb,
  consent_version varchar(40),
  consent_accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS verification_sessions_user_id_idx
  ON verification_sessions(user_id);

CREATE INDEX IF NOT EXISTS verification_sessions_provider_status_idx
  ON verification_sessions(provider_status);

CREATE TABLE IF NOT EXISTS verification_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_session_id uuid NOT NULL REFERENCES verification_sessions(id),
  provider_status varchar(40) NOT NULL,
  webhook_type varchar(60) NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  received_at timestamptz NOT NULL DEFAULT now(),
  signature_verified boolean NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS verification_events_session_id_idx
  ON verification_events(verification_session_id);
