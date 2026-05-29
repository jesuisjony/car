-- One-time additive enum change. PostgreSQL requires this value to be committed
-- before later DDL in this migration can use it in expressions.
ALTER TYPE verification_provider ADD VALUE IF NOT EXISTS 'mercado_pago';
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS mercado_pago_identity_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  state varchar(120) NOT NULL UNIQUE,
  dni_hash varchar(64) NOT NULL,
  provider_environment varchar(20) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'pending',
  result varchar(40),
  match_score_bucket varchar(20),
  provider_user_id varchar(120),
  code_verifier varchar(128),
  failure_code varchar(60),
  failure_reason varchar(120),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes',
  consumed_at timestamptz,
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS mercado_pago_identity_attempts_user_id_created_at_idx
  ON mercado_pago_identity_attempts(user_id, created_at);

CREATE INDEX IF NOT EXISTS mercado_pago_identity_attempts_state_idx
  ON mercado_pago_identity_attempts(state);

CREATE UNIQUE INDEX IF NOT EXISTS user_verifications_mp_approved_identity_unique
  ON user_verifications(user_id, provider, purpose)
  WHERE provider = 'mercado_pago'
    AND purpose = 'onboarding_identity'
    AND status = 'approved';

CREATE TABLE IF NOT EXISTS kyc_waitlist_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email varchar(120) NOT NULL,
  source varchar(40) NOT NULL,
  reason varchar(60) NOT NULL,
  status varchar(30) NOT NULL DEFAULT 'joined',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS kyc_waitlist_entries_user_reason_unique
  ON kyc_waitlist_entries(user_id, reason);

CREATE INDEX IF NOT EXISTS kyc_waitlist_entries_status_created_at_idx
  ON kyc_waitlist_entries(status, created_at);
