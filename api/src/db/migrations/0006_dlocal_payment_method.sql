DO $$ BEGIN
  ALTER TYPE payment_method ADD VALUE IF NOT EXISTS 'dlocal';
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;