DO $$ BEGIN
  CREATE TYPE notification_channel AS ENUM ('in_app', 'push', 'email');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE notification_delivery_status AS ENUM ('pending', 'delivered', 'failed', 'skipped');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE email_provider AS ENUM ('resend', 'brevo');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE email_delivery_status AS ENUM ('pending', 'sent', 'failed', 'skipped');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_key varchar(160) NOT NULL,
  event_version integer NOT NULL DEFAULT 1,
  channel notification_channel NOT NULL,
  title varchar(180) NOT NULL,
  body text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  dedupe_key varchar(120),
  delivery_status notification_delivery_status NOT NULL DEFAULT 'pending',
  provider_message_id varchar(255),
  provider_error text,
  read_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_id_created_at_idx
  ON notifications(user_id, created_at);

CREATE INDEX IF NOT EXISTS notifications_user_id_read_at_idx
  ON notifications(user_id, read_at);

CREATE INDEX IF NOT EXISTS notifications_event_key_created_at_idx
  ON notifications(event_key, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_event_channel_dedupe_key_unique
  ON notifications(user_id, event_key, channel, dedupe_key);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_key varchar(160) NOT NULL DEFAULT '*',
  channel notification_channel NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS notification_preferences_user_event_channel_unique
  ON notification_preferences(user_id, event_key, channel);

CREATE INDEX IF NOT EXISTS notification_preferences_user_id_channel_idx
  ON notification_preferences(user_id, channel);

CREATE TABLE IF NOT EXISTS email_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid REFERENCES notifications(id) ON DELETE SET NULL,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  event_key varchar(160) NOT NULL,
  provider email_provider NOT NULL DEFAULT 'resend',
  from_email varchar(320) NOT NULL,
  to_email varchar(320) NOT NULL,
  template_id varchar(120),
  subject varchar(180) NOT NULL,
  html_body text,
  text_body text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivery_status email_delivery_status NOT NULL DEFAULT 'pending',
  provider_message_id varchar(255),
  provider_error text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS email_logs_event_key_created_at_idx
  ON email_logs(event_key, created_at);

CREATE INDEX IF NOT EXISTS email_logs_user_id_created_at_idx
  ON email_logs(user_id, created_at);

CREATE INDEX IF NOT EXISTS email_logs_provider_message_id_idx
  ON email_logs(provider_message_id);
