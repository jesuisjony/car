-- Add new Didit KYC status values to the verification_status enum.
-- Safe to re-run: uses IF NOT EXISTS guards.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'verification_status'::regtype
      AND enumlabel = 'in_review'
  ) THEN
    ALTER TYPE "public"."verification_status" ADD VALUE 'in_review';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'verification_status'::regtype
      AND enumlabel = 'expired'
  ) THEN
    ALTER TYPE "public"."verification_status" ADD VALUE 'expired';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'verification_status'::regtype
      AND enumlabel = 'abandoned'
  ) THEN
    ALTER TYPE "public"."verification_status" ADD VALUE 'abandoned';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumtypid = 'verification_status'::regtype
      AND enumlabel = 'resubmitted'
  ) THEN
    ALTER TYPE "public"."verification_status" ADD VALUE 'resubmitted';
  END IF;
END $$;
