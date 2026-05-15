CREATE EXTENSION IF NOT EXISTS postgis;--> statement-breakpoint

CREATE TYPE "public"."booking_status" AS ENUM('pending', 'confirmed', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."car_catalog_source" AS ENUM('api_ninjas');--> statement-breakpoint
CREATE TYPE "public"."chat_audit_event_type" AS ENUM('message_sent', 'message_read', 'admin_decrypt', 'legal_export', 'retention_purge', 'upload_ticket_issued');--> statement-breakpoint
CREATE TYPE "public"."chat_message_type" AS ENUM('text', 'image');--> statement-breakpoint
CREATE TYPE "public"."driver_document_status" AS ENUM('pending', 'approved', 'rejected', 'requires_review', 'expired');--> statement-breakpoint
CREATE TYPE "public"."driver_document_type" AS ENUM('argentina_driver_license');--> statement-breakpoint
CREATE TYPE "public"."email_delivery_status" AS ENUM('pending', 'sent', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."email_provider" AS ENUM('resend', 'brevo');--> statement-breakpoint
CREATE TYPE "public"."notification_channel" AS ENUM('in_app', 'push', 'email');--> statement-breakpoint
CREATE TYPE "public"."notification_delivery_status" AS ENUM('pending', 'delivered', 'failed', 'skipped');--> statement-breakpoint
CREATE TYPE "public"."payment_escrow_status" AS ENUM('none', 'held', 'release_pending', 'released', 'refunded', 'disputed');--> statement-breakpoint
CREATE TYPE "public"."payment_event_source" AS ENUM('api', 'webhook', 'internal', 'sandbox');--> statement-breakpoint
CREATE TYPE "public"."payment_event_type" AS ENUM('payin_created', 'payin_updated', 'refund_created', 'refund_updated', 'payout_created', 'payout_updated', 'payout_released', 'webhook_received', 'webhook_rejected');--> statement-breakpoint
CREATE TYPE "public"."payment_method" AS ENUM('dlocal', 'mercado_pago', 'stripe', 'manual_transfer');--> statement-breakpoint
CREATE TYPE "public"."payment_provider" AS ENUM('dlocal', 'mercado_pago', 'stripe', 'manual_transfer');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('created', 'pending', 'authorized', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded', 'chargeback');--> statement-breakpoint
CREATE TYPE "public"."payout_method" AS ENUM('bank_transfer', 'instant_payment', 'card', 'cash_pick_up');--> statement-breakpoint
CREATE TYPE "public"."payout_status" AS ENUM('created', 'pending', 'on_hold', 'compliance_hold', 'delivered', 'paid', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('admin');--> statement-breakpoint
CREATE TYPE "public"."verification_level" AS ENUM('unverified', 'identity_verified', 'driver_license_verified');--> statement-breakpoint
CREATE TYPE "public"."verification_outcome_status" AS ENUM('pending', 'approved', 'rejected', 'requires_review', 'expired');--> statement-breakpoint
CREATE TYPE "public"."verification_provider" AS ENUM('didit', 'manual');--> statement-breakpoint
CREATE TYPE "public"."verification_purpose" AS ENUM('onboarding_identity', 'onboarding_driver_license', 'driver_upgrade');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('unverified', 'email_verified', 'phone_verified', 'dni_pending', 'dni_verified', 'rejected');--> statement-breakpoint
CREATE TABLE "account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"account_id" varchar(255) NOT NULL,
	"provider_id" varchar(128) NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"id_token" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ride_id" uuid NOT NULL,
	"passenger_user_id" uuid NOT NULL,
	"status" "booking_status" DEFAULT 'pending' NOT NULL,
	"seats_reserved" integer DEFAULT 1 NOT NULL,
	"total_price_ars_cents" integer NOT NULL,
	"completed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "car_makes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"normalized_name" varchar(120) NOT NULL,
	"source" "car_catalog_source" DEFAULT 'api_ninjas' NOT NULL,
	"source_year" integer,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "car_models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"make_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"normalized_name" varchar(120) NOT NULL,
	"source" "car_catalog_source" DEFAULT 'api_ninjas' NOT NULL,
	"source_year" integer,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" uuid,
	"event_type" "chat_audit_event_type" NOT NULL,
	"booking_id" uuid,
	"thread_id" uuid,
	"message_id" uuid,
	"reason" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_key_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"version" integer NOT NULL,
	"wrapped_dek" text NOT NULL,
	"wrap_iv" varchar(64) NOT NULL,
	"wrap_auth_tag" varchar(64) NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_message_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_id" uuid NOT NULL,
	"object_key" text NOT NULL,
	"mime_type" varchar(64) NOT NULL,
	"size_bytes" integer NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"thread_id" uuid NOT NULL,
	"sender_user_id" uuid NOT NULL,
	"client_message_id" uuid NOT NULL,
	"message_type" "chat_message_type" NOT NULL,
	"encrypted_content" text NOT NULL,
	"iv" varchar(64) NOT NULL,
	"auth_tag" varchar(64) NOT NULL,
	"key_version" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "chat_threads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "driver_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"user_verification_id" uuid,
	"document_type" "driver_document_type" DEFAULT 'argentina_driver_license' NOT NULL,
	"status" "driver_document_status" DEFAULT 'pending' NOT NULL,
	"issuing_country" varchar(2) NOT NULL,
	"license_number" varchar(64),
	"license_category" varchar(32),
	"expires_at" timestamp with time zone,
	"front_evidence_url" text,
	"back_evidence_url" text,
	"selfie_evidence_url" text,
	"provider_document_id" varchar(120),
	"provider_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"rejection_reason" text,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "email_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notification_id" uuid,
	"user_id" uuid,
	"event_key" varchar(160) NOT NULL,
	"provider" "email_provider" DEFAULT 'resend' NOT NULL,
	"from_email" varchar(320) NOT NULL,
	"to_email" varchar(320) NOT NULL,
	"template_id" varchar(120),
	"subject" varchar(180) NOT NULL,
	"html_body" text,
	"text_body" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"delivery_status" "email_delivery_status" DEFAULT 'pending' NOT NULL,
	"provider_message_id" varchar(255),
	"provider_error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "manual_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" varchar(40) NOT NULL,
	"status" varchar(40) DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_key" varchar(160) DEFAULT '*' NOT NULL,
	"channel" "notification_channel" NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"event_key" varchar(160) NOT NULL,
	"event_version" integer DEFAULT 1 NOT NULL,
	"channel" "notification_channel" NOT NULL,
	"title" varchar(180) NOT NULL,
	"body" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"dedupe_key" varchar(120),
	"delivery_status" "notification_delivery_status" DEFAULT 'pending' NOT NULL,
	"provider_message_id" varchar(255),
	"provider_error" text,
	"read_at" timestamp with time zone,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid,
	"payout_id" uuid,
	"provider" "payment_provider" DEFAULT 'dlocal' NOT NULL,
	"event_type" "payment_event_type" NOT NULL,
	"source" "payment_event_source" NOT NULL,
	"provider_event_id" varchar(160),
	"event_dedupe_key" varchar(220) NOT NULL,
	"signature_verified" boolean DEFAULT false NOT NULL,
	"raw_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"normalized_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"processing_error" text
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"passenger_user_id" uuid NOT NULL,
	"driver_user_id" uuid NOT NULL,
	"provider" "payment_provider" DEFAULT 'dlocal' NOT NULL,
	"method" "payment_method" DEFAULT 'dlocal' NOT NULL,
	"provider_payment_id" varchar(120),
	"provider_order_id" varchar(125) NOT NULL,
	"status" "payment_status" DEFAULT 'created' NOT NULL,
	"provider_status" varchar(40),
	"provider_status_code" varchar(20),
	"provider_status_detail" text,
	"escrow_status" "payment_escrow_status" DEFAULT 'none' NOT NULL,
	"currency" varchar(3) DEFAULT 'ARS' NOT NULL,
	"gross_amount_cents" integer NOT NULL,
	"platform_fee_cents" integer DEFAULT 0 NOT NULL,
	"driver_amount_cents" integer NOT NULL,
	"amount_ars_cents" integer NOT NULL,
	"idempotency_key" varchar(42) NOT NULL,
	"checkout_url" text,
	"notification_url" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"settled" boolean DEFAULT false NOT NULL,
	"authorized_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"refunded_at" timestamp with time zone,
	"released_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"booking_id" uuid NOT NULL,
	"driver_user_id" uuid NOT NULL,
	"provider" "payment_provider" DEFAULT 'dlocal' NOT NULL,
	"provider_payout_id" varchar(120),
	"external_id" varchar(125) NOT NULL,
	"status" "payout_status" DEFAULT 'created' NOT NULL,
	"provider_status" varchar(40),
	"provider_status_code" varchar(20),
	"provider_status_detail" text,
	"amount_cents" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'ARS' NOT NULL,
	"country" varchar(2) DEFAULT 'AR' NOT NULL,
	"method" "payout_method" NOT NULL,
	"flow_type" varchar(10) DEFAULT 'B2C' NOT NULL,
	"on_hold" boolean DEFAULT true NOT NULL,
	"idempotency_key" varchar(42) NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"released_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"failed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"driver_user_id" uuid NOT NULL,
	"origin_city" varchar(80) NOT NULL,
	"destination_city" varchar(80) NOT NULL,
	"origin_geom" geography(Point,4326) NOT NULL,
	"destination_geom" geography(Point,4326) NOT NULL,
	"departure_at" timestamp with time zone NOT NULL,
	"available_seats" integer DEFAULT 1 NOT NULL,
	"seat_price_ars_cents" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" varchar(120),
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "user_role" NOT NULL,
	"granted_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" "verification_provider" DEFAULT 'didit' NOT NULL,
	"purpose" "verification_purpose" NOT NULL,
	"target_level" "verification_level" NOT NULL,
	"achieved_level" "verification_level" DEFAULT 'unverified' NOT NULL,
	"status" "verification_outcome_status" DEFAULT 'pending' NOT NULL,
	"verification_session_id" uuid,
	"manual_verification_id" uuid,
	"country_code" varchar(2),
	"notes" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"reviewed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" varchar(120) NOT NULL,
	"email" varchar(120) NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"phone_number" varchar(32),
	"phone_number_verified" boolean DEFAULT false NOT NULL,
	"dni" varchar(32),
	"trust_score" integer DEFAULT 0 NOT NULL,
	"verification_status" "verification_status" DEFAULT 'unverified' NOT NULL,
	"verification_level" "verification_level" DEFAULT 'unverified' NOT NULL,
	"country_code" varchar(2),
	"declared_has_argentine_license" boolean DEFAULT false NOT NULL,
	"driver_license_issuer_country" varchar(2),
	"driver_license_number" varchar(64),
	"driver_license_category" varchar(32),
	"driver_license_expires_at" timestamp with time zone,
	"driver_license_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_phone_number_unique" UNIQUE("phone_number")
);
--> statement-breakpoint
CREATE TABLE "verification_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"verification_session_id" uuid NOT NULL,
	"provider_status" varchar(40) NOT NULL,
	"webhook_type" varchar(60) NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"signature_verified" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" "verification_provider" DEFAULT 'didit' NOT NULL,
	"provider_session_id" uuid NOT NULL,
	"provider_session_number" integer,
	"provider_status" varchar(40) NOT NULL,
	"local_status" "verification_status" DEFAULT 'dni_pending' NOT NULL,
	"workflow_id" varchar(120) NOT NULL,
	"callback_url" text,
	"verification_url" text NOT NULL,
	"session_token" text NOT NULL,
	"vendor_data" varchar(120),
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"decision" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"consent_version" varchar(40),
	"consent_accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "verification_sessions_provider_session_id_unique" UNIQUE("provider_session_id")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "waitlist_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(120) NOT NULL,
	"phone" varchar(32) NOT NULL,
	"city" varchar(80),
	"status" varchar(32) DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"first_message_sent" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_ride_id_rides_id_fk" FOREIGN KEY ("ride_id") REFERENCES "public"."rides"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_passenger_user_id_users_id_fk" FOREIGN KEY ("passenger_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "car_models" ADD CONSTRAINT "car_models_make_id_car_makes_id_fk" FOREIGN KEY ("make_id") REFERENCES "public"."car_makes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_audit_events" ADD CONSTRAINT "chat_audit_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_audit_events" ADD CONSTRAINT "chat_audit_events_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_audit_events" ADD CONSTRAINT "chat_audit_events_thread_id_chat_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."chat_threads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_audit_events" ADD CONSTRAINT "chat_audit_events_message_id_chat_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."chat_messages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_message_attachments" ADD CONSTRAINT "chat_message_attachments_message_id_chat_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."chat_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_thread_id_chat_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."chat_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_sender_user_id_users_id_fk" FOREIGN KEY ("sender_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_threads" ADD CONSTRAINT "chat_threads_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_documents" ADD CONSTRAINT "driver_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "driver_documents" ADD CONSTRAINT "driver_documents_user_verification_id_user_verifications_id_fk" FOREIGN KEY ("user_verification_id") REFERENCES "public"."user_verifications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_notification_id_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."notifications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_logs" ADD CONSTRAINT "email_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manual_verifications" ADD CONSTRAINT "manual_verifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payout_id_payouts_id_fk" FOREIGN KEY ("payout_id") REFERENCES "public"."payouts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_passenger_user_id_users_id_fk" FOREIGN KEY ("passenger_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_driver_user_id_users_id_fk" FOREIGN KEY ("driver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_driver_user_id_users_id_fk" FOREIGN KEY ("driver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rides" ADD CONSTRAINT "rides_driver_user_id_users_id_fk" FOREIGN KEY ("driver_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_granted_by_user_id_users_id_fk" FOREIGN KEY ("granted_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_verification_session_id_verification_sessions_id_fk" FOREIGN KEY ("verification_session_id") REFERENCES "public"."verification_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_manual_verification_id_manual_verifications_id_fk" FOREIGN KEY ("manual_verification_id") REFERENCES "public"."manual_verifications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_events" ADD CONSTRAINT "verification_events_verification_session_id_verification_sessions_id_fk" FOREIGN KEY ("verification_session_id") REFERENCES "public"."verification_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verification_sessions" ADD CONSTRAINT "verification_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "account_provider_account_id_unique" ON "account" USING btree ("provider_id","account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "car_makes_normalized_name_unique" ON "car_makes" USING btree ("normalized_name");--> statement-breakpoint
CREATE UNIQUE INDEX "car_models_make_id_normalized_name_unique" ON "car_models" USING btree ("make_id","normalized_name");--> statement-breakpoint
CREATE INDEX "chat_audit_events_booking_created_at_idx" ON "chat_audit_events" USING btree ("booking_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_key_versions_version_unique" ON "chat_key_versions" USING btree ("version");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_message_attachments_message_id_unique" ON "chat_message_attachments" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "chat_messages_thread_created_at_idx" ON "chat_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_messages_thread_client_message_id_unique" ON "chat_messages" USING btree ("thread_id","client_message_id");--> statement-breakpoint
CREATE UNIQUE INDEX "chat_threads_booking_id_unique" ON "chat_threads" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "driver_documents_user_id_type_created_at_idx" ON "driver_documents" USING btree ("user_id","document_type","created_at");--> statement-breakpoint
CREATE INDEX "driver_documents_user_id_status_idx" ON "driver_documents" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "email_logs_event_key_created_at_idx" ON "email_logs" USING btree ("event_key","created_at");--> statement-breakpoint
CREATE INDEX "email_logs_user_id_created_at_idx" ON "email_logs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "email_logs_provider_message_id_idx" ON "email_logs" USING btree ("provider_message_id");--> statement-breakpoint
CREATE UNIQUE INDEX "notification_preferences_user_event_channel_unique" ON "notification_preferences" USING btree ("user_id","event_key","channel");--> statement-breakpoint
CREATE INDEX "notification_preferences_user_id_channel_idx" ON "notification_preferences" USING btree ("user_id","channel");--> statement-breakpoint
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_user_id_read_at_idx" ON "notifications" USING btree ("user_id","read_at");--> statement-breakpoint
CREATE INDEX "notifications_event_key_created_at_idx" ON "notifications" USING btree ("event_key","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_user_event_channel_dedupe_key_unique" ON "notifications" USING btree ("user_id","event_key","channel","dedupe_key");--> statement-breakpoint
CREATE INDEX "payment_events_payment_received_at_idx" ON "payment_events" USING btree ("payment_id","received_at");--> statement-breakpoint
CREATE INDEX "payment_events_payout_received_at_idx" ON "payment_events" USING btree ("payout_id","received_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_events_dedupe_key_unique" ON "payment_events" USING btree ("provider","event_dedupe_key");--> statement-breakpoint
CREATE INDEX "payments_booking_created_at_idx" ON "payments" USING btree ("booking_id","created_at");--> statement-breakpoint
CREATE INDEX "payments_passenger_created_at_idx" ON "payments" USING btree ("passenger_user_id","created_at");--> statement-breakpoint
CREATE INDEX "payments_driver_created_at_idx" ON "payments" USING btree ("driver_user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_payment_id_unique" ON "payments" USING btree ("provider","provider_payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_provider_order_id_unique" ON "payments" USING btree ("provider","provider_order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_idempotency_key_unique" ON "payments" USING btree ("idempotency_key");--> statement-breakpoint
CREATE INDEX "payouts_payment_created_at_idx" ON "payouts" USING btree ("payment_id","created_at");--> statement-breakpoint
CREATE INDEX "payouts_driver_created_at_idx" ON "payouts" USING btree ("driver_user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payouts_provider_payout_id_unique" ON "payouts" USING btree ("provider","provider_payout_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payouts_external_id_unique" ON "payouts" USING btree ("provider","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "payouts_idempotency_key_unique" ON "payouts" USING btree ("idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "user_roles_user_id_role_unique" ON "user_roles" USING btree ("user_id","role");--> statement-breakpoint
CREATE INDEX "user_verifications_user_id_created_at_idx" ON "user_verifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "user_verifications_user_id_status_idx" ON "user_verifications" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "user_verifications_session_id_idx" ON "user_verifications" USING btree ("verification_session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "verification_identifier_value_unique" ON "verification" USING btree ("identifier","value");--> statement-breakpoint
CREATE UNIQUE INDEX "waitlist_contacts_phone_unique" ON "waitlist_contacts" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "waitlist_contacts_status_created_at_idx" ON "waitlist_contacts" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "waitlist_contacts_created_at_idx" ON "waitlist_contacts" USING btree ("created_at");