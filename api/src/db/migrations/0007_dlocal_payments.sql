DO $$ BEGIN
  CREATE TYPE payment_provider AS ENUM ('dlocal', 'mercado_pago', 'stripe', 'manual_transfer');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM (
    'created',
    'pending',
    'authorized',
    'paid',
    'failed',
    'cancelled',
    'refunded',
    'partially_refunded',
    'chargeback'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_escrow_status AS ENUM (
    'none',
    'held',
    'release_pending',
    'released',
    'refunded',
    'disputed'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payout_status AS ENUM (
    'created',
    'pending',
    'on_hold',
    'compliance_hold',
    'delivered',
    'paid',
    'failed',
    'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payout_method AS ENUM ('bank_transfer', 'instant_payment', 'card', 'cash_pick_up');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_event_type AS ENUM (
    'payin_created',
    'payin_updated',
    'refund_created',
    'refund_updated',
    'payout_created',
    'payout_updated',
    'payout_released',
    'webhook_received',
    'webhook_rejected'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE payment_event_source AS ENUM ('api', 'webhook', 'internal', 'sandbox');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id),
  passenger_user_id uuid NOT NULL REFERENCES users(id),
  driver_user_id uuid NOT NULL REFERENCES users(id),
  provider payment_provider NOT NULL DEFAULT 'dlocal',
  method payment_method NOT NULL DEFAULT 'dlocal',
  provider_payment_id varchar(120),
  provider_order_id varchar(125) NOT NULL,
  status payment_status NOT NULL DEFAULT 'created',
  provider_status varchar(40),
  provider_status_code varchar(20),
  provider_status_detail text,
  escrow_status payment_escrow_status NOT NULL DEFAULT 'none',
  currency varchar(3) NOT NULL DEFAULT 'ARS',
  gross_amount_cents integer NOT NULL,
  platform_fee_cents integer NOT NULL DEFAULT 0,
  driver_amount_cents integer NOT NULL,
  amount_ars_cents integer NOT NULL,
  idempotency_key varchar(42) NOT NULL,
  checkout_url text,
  notification_url text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  settled boolean NOT NULL DEFAULT false,
  authorized_at timestamptz,
  paid_at timestamptz,
  failed_at timestamptz,
  cancelled_at timestamptz,
  refunded_at timestamptz,
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS passenger_user_id uuid REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS driver_user_id uuid REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS provider payment_provider NOT NULL DEFAULT 'dlocal',
  ADD COLUMN IF NOT EXISTS provider_order_id varchar(125),
  ADD COLUMN IF NOT EXISTS status payment_status NOT NULL DEFAULT 'created',
  ADD COLUMN IF NOT EXISTS provider_status varchar(40),
  ADD COLUMN IF NOT EXISTS provider_status_code varchar(20),
  ADD COLUMN IF NOT EXISTS provider_status_detail text,
  ADD COLUMN IF NOT EXISTS escrow_status payment_escrow_status NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS currency varchar(3) NOT NULL DEFAULT 'ARS',
  ADD COLUMN IF NOT EXISTS gross_amount_cents integer,
  ADD COLUMN IF NOT EXISTS platform_fee_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS driver_amount_cents integer,
  ADD COLUMN IF NOT EXISTS idempotency_key varchar(42),
  ADD COLUMN IF NOT EXISTS checkout_url text,
  ADD COLUMN IF NOT EXISTS notification_url text,
  ADD COLUMN IF NOT EXISTS authorized_at timestamptz,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS failed_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz,
  ADD COLUMN IF NOT EXISTS released_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE payments p
SET
  passenger_user_id = COALESCE(p.passenger_user_id, b.passenger_user_id),
  driver_user_id = COALESCE(p.driver_user_id, r.driver_user_id),
  provider_order_id = COALESCE(p.provider_order_id, 'legacy_' || replace(p.id::text, '-', '')),
  gross_amount_cents = COALESCE(p.gross_amount_cents, p.amount_ars_cents),
  driver_amount_cents = COALESCE(p.driver_amount_cents, p.amount_ars_cents - p.platform_fee_cents),
  idempotency_key = COALESCE(p.idempotency_key, left('legacy_' || replace(p.id::text, '-', ''), 42)),
  status = CASE WHEN p.settled THEN 'paid'::payment_status ELSE p.status END,
  escrow_status = CASE WHEN p.settled THEN 'released'::payment_escrow_status ELSE p.escrow_status END,
  updated_at = now()
FROM bookings b
JOIN rides r ON r.id = b.ride_id
WHERE p.booking_id = b.id;

ALTER TABLE payments
  ALTER COLUMN passenger_user_id SET NOT NULL,
  ALTER COLUMN driver_user_id SET NOT NULL,
  ALTER COLUMN provider_order_id SET NOT NULL,
  ALTER COLUMN gross_amount_cents SET NOT NULL,
  ALTER COLUMN driver_amount_cents SET NOT NULL,
  ALTER COLUMN idempotency_key SET NOT NULL;

CREATE INDEX IF NOT EXISTS payments_booking_created_at_idx
  ON payments(booking_id, created_at);

CREATE INDEX IF NOT EXISTS payments_passenger_created_at_idx
  ON payments(passenger_user_id, created_at);

CREATE INDEX IF NOT EXISTS payments_driver_created_at_idx
  ON payments(driver_user_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_payment_id_unique
  ON payments(provider, provider_payment_id);

CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_order_id_unique
  ON payments(provider, provider_order_id);

CREATE UNIQUE INDEX IF NOT EXISTS payments_idempotency_key_unique
  ON payments(idempotency_key);

CREATE TABLE IF NOT EXISTS payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES payments(id),
  booking_id uuid NOT NULL REFERENCES bookings(id),
  driver_user_id uuid NOT NULL REFERENCES users(id),
  provider payment_provider NOT NULL DEFAULT 'dlocal',
  provider_payout_id varchar(120),
  external_id varchar(125) NOT NULL,
  status payout_status NOT NULL DEFAULT 'created',
  provider_status varchar(40),
  provider_status_code varchar(20),
  provider_status_detail text,
  amount_cents integer NOT NULL,
  currency varchar(3) NOT NULL DEFAULT 'ARS',
  country varchar(2) NOT NULL DEFAULT 'AR',
  method payout_method NOT NULL,
  flow_type varchar(10) NOT NULL DEFAULT 'B2C',
  on_hold boolean NOT NULL DEFAULT true,
  idempotency_key varchar(42) NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  released_at timestamptz,
  paid_at timestamptz,
  failed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payouts_payment_created_at_idx
  ON payouts(payment_id, created_at);

CREATE INDEX IF NOT EXISTS payouts_driver_created_at_idx
  ON payouts(driver_user_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS payouts_provider_payout_id_unique
  ON payouts(provider, provider_payout_id);

CREATE UNIQUE INDEX IF NOT EXISTS payouts_external_id_unique
  ON payouts(provider, external_id);

CREATE UNIQUE INDEX IF NOT EXISTS payouts_idempotency_key_unique
  ON payouts(idempotency_key);

CREATE TABLE IF NOT EXISTS payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid REFERENCES payments(id) ON DELETE SET NULL,
  payout_id uuid REFERENCES payouts(id) ON DELETE SET NULL,
  provider payment_provider NOT NULL DEFAULT 'dlocal',
  event_type payment_event_type NOT NULL,
  source payment_event_source NOT NULL,
  provider_event_id varchar(160),
  event_dedupe_key varchar(220) NOT NULL,
  signature_verified boolean NOT NULL DEFAULT false,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  normalized_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  processing_error text
);

CREATE INDEX IF NOT EXISTS payment_events_payment_received_at_idx
  ON payment_events(payment_id, received_at);

CREATE INDEX IF NOT EXISTS payment_events_payout_received_at_idx
  ON payment_events(payout_id, received_at);

CREATE UNIQUE INDEX IF NOT EXISTS payment_events_dedupe_key_unique
  ON payment_events(provider, event_dedupe_key);