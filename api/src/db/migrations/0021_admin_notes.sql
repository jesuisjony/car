CREATE TABLE IF NOT EXISTS admin_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  resource_type varchar(64),
  resource_id varchar(120),
  note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_notes_user_created_at_idx
  ON admin_notes (user_id, created_at);

CREATE INDEX IF NOT EXISTS admin_notes_author_created_at_idx
  ON admin_notes (author_user_id, created_at);

CREATE INDEX IF NOT EXISTS admin_notes_resource_created_at_idx
  ON admin_notes (resource_type, resource_id, created_at);