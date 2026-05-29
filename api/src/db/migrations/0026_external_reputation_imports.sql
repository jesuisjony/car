CREATE TYPE "public"."external_reputation_provider" AS ENUM('carpoolear', 'blablacar');
CREATE TYPE "public"."external_reputation_import_status" AS ENUM('not_started', 'imported', 'name_mismatch', 'provider_error', 'disabled');

CREATE TABLE "external_reputation_imports" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "provider" "external_reputation_provider" NOT NULL,
  "external_user_id" varchar(120) NOT NULL,
  "external_display_name" varchar(160),
  "status" "external_reputation_import_status" NOT NULL DEFAULT 'not_started',
  "name_match_score" double precision,
  "trips_count" integer NOT NULL DEFAULT 0,
  "ratings_count" integer NOT NULL DEFAULT 0,
  "comments_count" integer NOT NULL DEFAULT 0,
  "error_code" varchar(80),
  "error_message" text,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "imported_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "external_user_reviews" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "provider" "external_reputation_provider" NOT NULL,
  "external_review_id" varchar(160) NOT NULL,
  "external_author_id" varchar(160),
  "external_author_name" varchar(160) NOT NULL,
  "subject_role" "trip_participant_role" DEFAULT 'driver' NOT NULL,
  "score" integer NOT NULL,
  "comment" text,
  "external_trip_id" varchar(160),
  "external_created_at" timestamp with time zone,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX "external_reputation_imports_user_provider_unique"
  ON "external_reputation_imports" ("user_id", "provider");
CREATE UNIQUE INDEX "external_reputation_imports_provider_external_user_unique"
  ON "external_reputation_imports" ("provider", "external_user_id");
CREATE INDEX "external_reputation_imports_user_status_idx"
  ON "external_reputation_imports" ("user_id", "status");
CREATE UNIQUE INDEX "external_user_reviews_provider_review_unique"
  ON "external_user_reviews" ("provider", "external_review_id");
CREATE INDEX "external_user_reviews_user_provider_created_at_idx"
  ON "external_user_reviews" ("user_id", "provider", "created_at");
