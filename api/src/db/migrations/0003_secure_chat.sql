DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE chat_message_type AS ENUM ('text', 'image');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE chat_audit_event_type AS ENUM (
    'message_sent',
    'message_read',
    'admin_decrypt',
    'legal_export',
    'retention_purge',
    'upload_ticket_issued'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS status booking_status NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS bookings_status_idx
  ON bookings(status);

CREATE INDEX IF NOT EXISTS bookings_completed_at_idx
  ON bookings(completed_at);

CREATE TABLE IF NOT EXISTS chat_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS chat_threads_booking_id_unique
  ON chat_threads(booking_id);

CREATE TABLE IF NOT EXISTS chat_key_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version integer NOT NULL,
  wrapped_dek text NOT NULL,
  wrap_iv varchar(64) NOT NULL,
  wrap_auth_tag varchar(64) NOT NULL,
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS chat_key_versions_version_unique
  ON chat_key_versions(version);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_user_id uuid NOT NULL REFERENCES users(id),
  client_message_id uuid NOT NULL,
  message_type chat_message_type NOT NULL,
  encrypted_content text NOT NULL,
  iv varchar(64) NOT NULL,
  auth_tag varchar(64) NOT NULL,
  key_version integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS chat_messages_thread_created_at_idx
  ON chat_messages(thread_id, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS chat_messages_thread_client_message_id_unique
  ON chat_messages(thread_id, client_message_id);

CREATE TABLE IF NOT EXISTS chat_message_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
  object_key text NOT NULL,
  mime_type varchar(64) NOT NULL,
  size_bytes integer NOT NULL,
  sha256 varchar(64) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS chat_message_attachments_message_id_unique
  ON chat_message_attachments(message_id);

CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  granted_by_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_id_role_unique
  ON user_roles(user_id, role);

CREATE TABLE IF NOT EXISTS chat_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  event_type chat_audit_event_type NOT NULL,
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  thread_id uuid REFERENCES chat_threads(id) ON DELETE SET NULL,
  message_id uuid REFERENCES chat_messages(id) ON DELETE SET NULL,
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS chat_audit_events_booking_created_at_idx
  ON chat_audit_events(booking_id, created_at);