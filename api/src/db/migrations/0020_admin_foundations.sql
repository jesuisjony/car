DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'user_role'::regtype
      AND enumlabel = 'superadmin'
  ) THEN
    ALTER TYPE "public"."user_role" ADD VALUE 'superadmin';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'user_role'::regtype
      AND enumlabel = 'moderator'
  ) THEN
    ALTER TYPE "public"."user_role" ADD VALUE 'moderator';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_role user_role,
  target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  resource_type varchar(64) NOT NULL,
  resource_id varchar(120),
  action varchar(64) NOT NULL,
  reason text,
  request_id varchar(120),
  ip_address varchar(120),
  user_agent text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS admin_audit_logs_actor_created_at_idx
  ON admin_audit_logs (actor_user_id, created_at);

CREATE INDEX IF NOT EXISTS admin_audit_logs_target_user_created_at_idx
  ON admin_audit_logs (target_user_id, created_at);

CREATE INDEX IF NOT EXISTS admin_audit_logs_resource_created_at_idx
  ON admin_audit_logs (resource_type, resource_id, created_at);

CREATE INDEX IF NOT EXISTS admin_audit_logs_action_created_at_idx
  ON admin_audit_logs (action, created_at);