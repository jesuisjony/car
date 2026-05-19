DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type
    WHERE typname = 'email_otp_purpose'
  ) THEN
    CREATE TYPE "public"."email_otp_purpose" AS ENUM ('signup_verification');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "email_otp_verifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL,
  "email" varchar(320) NOT NULL,
  "purpose" "email_otp_purpose" DEFAULT 'signup_verification' NOT NULL,
  "otp_hash" varchar(128) NOT NULL,
  "attempt_count" integer DEFAULT 0 NOT NULL,
  "max_attempts" integer DEFAULT 5 NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "sent_at" timestamp with time zone DEFAULT now() NOT NULL,
  "verified_at" timestamp with time zone,
  "provider" "email_provider" DEFAULT 'resend' NOT NULL,
  "delivery_status" "email_delivery_status" DEFAULT 'pending' NOT NULL,
  "provider_message_id" varchar(255),
  "provider_error" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

DO $$
BEGIN
  ALTER TABLE "email_otp_verifications"
    ADD CONSTRAINT "email_otp_verifications_user_id_users_id_fk"
    FOREIGN KEY ("user_id")
    REFERENCES "public"."users"("id")
    ON DELETE cascade
    ON UPDATE no action;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "email_otp_verifications_user_purpose_created_at_idx"
  ON "email_otp_verifications" ("user_id", "purpose", "created_at");
CREATE INDEX IF NOT EXISTS "email_otp_verifications_email_purpose_created_at_idx"
  ON "email_otp_verifications" ("email", "purpose", "created_at");
CREATE INDEX IF NOT EXISTS "email_otp_verifications_provider_message_id_idx"
  ON "email_otp_verifications" ("provider_message_id");
