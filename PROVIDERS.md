# Provider Setup Guide

This document lists every external provider currently used or planned in this repository, with practical setup steps for local and production environments.

## 0. Pre-setup (do this once)

1. Copy environment template:
   - `cp .env.example .env`
2. Decide your base URLs:
   - API base URL (example: `http://localhost:3007` in local)
   - App/web callback URL (example: `http://localhost:8083` in local)
3. For local webhook testing, expose your API publicly (for example with Cloudflare Tunnel or ngrok).
4. Restart API after every env change:
   - `bun --cwd api run dev`

### Authentication environments

- Local development:
  - `NODE_ENV=development`
  - `BETTER_AUTH_URL=http://localhost:3007`
  - `EXPO_PUBLIC_BETTER_AUTH_URL=http://localhost:3007/api/auth`
  - `BETTER_AUTH_SECURE_COOKIES=false`
  - `EMAIL_OTP_PROVIDER=console`
- Automated tests:
  - `NODE_ENV=test`
  - `BETTER_AUTH_SECURE_COOKIES=false`
  - Keep OAuth credentials unset unless a test explicitly needs them.
- Production:
  - `NODE_ENV=production`
  - Use HTTPS for `BETTER_AUTH_URL` and `EXPO_PUBLIC_BETTER_AUTH_URL`
  - `BETTER_AUTH_SECURE_COOKIES=true`
  - Set `BETTER_AUTH_COOKIE_DOMAIN` only if you intentionally share cookies across subdomains.

### Railway decision

- Selected API hosting provider: Railway.
- Deployment profile: cheapest practical setup (Hobby plan), single API replica, single region.
- Cost approach: keep infra minimal at launch, then scale only after real traffic and webhook load justify it.

---

## 1. dLocal (Primary Payments)

Status in codebase: active payment provider via `/payments/create`, `/webhooks/dlocal`, and dLocal payout helpers.

### Setup steps

1. Create or use your dLocal merchant account.
2. Confirm payins and payouts are enabled for Argentina.
3. Collect payins credentials:
   - X-Login
   - X-Trans-Key
   - Secret key
4. Collect payouts credentials:
   - Client ID
   - Client secret
5. Configure webhook notification endpoints:
   - `https://<your-api-host>/webhooks/dlocal`
6. Configure app callback URL for redirect payins:
   - `https://<your-app-host>/payment/dlocal/return`
7. Add env vars:
   - `DLOCAL_ENV`
   - `DLOCAL_PAYINS_BASE_URL`
   - `DLOCAL_PAYINS_X_LOGIN`
   - `DLOCAL_PAYINS_X_TRANS_KEY`
   - `DLOCAL_PAYINS_SECRET_KEY`
   - `DLOCAL_PAYINS_NOTIFICATION_URL`
   - `DLOCAL_PAYINS_CALLBACK_URL`
   - `DLOCAL_PAYOUTS_BASE_URL`
   - `DLOCAL_PAYOUTS_CLIENT_ID`
   - `DLOCAL_PAYOUTS_CLIENT_SECRET`
   - `DLOCAL_PAYOUTS_NOTIFICATION_URL`
   - `DLOCAL_PLATFORM_FEE_BPS`
   - `DLOCAL_DEFAULT_COUNTRY`
   - `DLOCAL_DEFAULT_CURRENCY`
   - `DLOCAL_WEBHOOK_MAX_SKEW_SECONDS`
8. Restart the API.
9. Test payment creation with `POST /payments/create`.
10. Confirm webhook signature validation is passing in `/webhooks/dlocal`.

### Notes

- dLocal credentials are server-side only. Do not expose them as Expo public variables.
- The app should call the API payment routes instead of talking to dLocal directly.
- Webhook handling verifies dLocal authorization signatures and deduplicates provider events.

---

## 2. Didit (KYC Verification)

Status in codebase: active KYC provider via session creation, status lookup, callback, and webhook ingestion.

### Setup steps

1. Create a Didit business account.
2. In Didit Console, open or create one Application (Didit calls this "Application").
3. In that Application, create two workflows:
   - Identity workflow (for users without Argentine driver license)
   - Driver-license workflow (for users with Argentine driver license)
4. Collect credentials from that Application:
   - API key
   - Webhook secret
   - Workflow IDs for both flows
5. Configure webhook endpoint in Didit:
   - `https://<your-api-host>/verification/kyc/webhooks/didit`
6. Configure callback URL (frontend return URL):
   - Example: `http://localhost:8083/verification/complete`
7. Add env vars:
   - `DIDIT_API_KEY`
   - `DIDIT_WEBHOOK_SECRET`
   - `DIDIT_WORKFLOW_ID` (default fallback workflow)
   - `DIDIT_WORKFLOW_IDENTITY` (identity flow)
   - `DIDIT_WORKFLOW_DRIVER_LICENSE` (driver-license flow)
   - `DIDIT_WORKFLOW_DRIVER_BACKGROUND_CHECK` (driver background-check flow)
   - `DIDIT_API_BASE_URL` (default already set)
   - `DIDIT_CALLBACK_URL`
   - `EXPO_PUBLIC_KYC_USER_ID` (test user UUID for app bootstrap)
8. Restart the API and app.
9. Test flow:
   - Start verification with branch selection: `POST /verification/start`
   - Create identity-only session: `POST /verification/kyc/sessions`
   - Read status: `GET /verification/kyc/status/:userId`
   - Receive webhook: `POST /verification/kyc/webhooks/didit`

### Didit Console -> env variable mapping

1. `DIDIT_API_KEY`:
   - Didit Console -> current Application -> API and Webhooks -> API Key.
2. `DIDIT_WEBHOOK_SECRET`:
   - Didit Console -> current Application -> API and Webhooks -> Webhook Secret Key.
3. `DIDIT_WORKFLOW_IDENTITY`:
   - Didit Console -> Workflows -> open your identity flow -> copy workflow UUID.
4. `DIDIT_WORKFLOW_DRIVER_LICENSE`:
   - Didit Console -> Workflows -> open your driver-license flow -> copy workflow UUID.
5. `DIDIT_WORKFLOW_ID`:
   - Set to one of the two workflow IDs above as a fallback default.
6. `DIDIT_API_BASE_URL`:
   - Keep `https://verification.didit.me/v3` unless Didit gives you a different private endpoint.
7. `DIDIT_CALLBACK_URL`:
   - Your frontend completion URL (example: `http://localhost:8083/verification/complete`).

### About sandbox and Didit Applications

- You do not pass `sandbox` or `production` in the request body.
- Didit does not expose a required "sandbox toggle" in our current server flow.
- Environment is selected by which Application credentials your API loads.
- You can start with one Application for testing and add a second one for staging or production when you are ready.
- Recommendation: separate Applications per environment for safety, but it is not a blocker to start integration.

### Server connection checklist (first implementation pass)

1. Ensure `DIDIT_API_KEY` and `DIDIT_WEBHOOK_SECRET` are loaded by the API process.
2. Ensure workflow IDs are configured: `DIDIT_WORKFLOW_IDENTITY`, `DIDIT_WORKFLOW_DRIVER_LICENSE`, and `DIDIT_WORKFLOW_DRIVER_BACKGROUND_CHECK`.
3. Confirm webhook URL is reachable over public HTTPS in local mode when testing real webhooks.
4. Send a Didit test webhook from the console and verify API responds `200`.
5. Confirm webhook signatures are validated with `x-signature-v2` and `x-signature-simple` fallback.
6. Confirm an approved identity flow does not grant `canDrive=true`.
7. Confirm an approved Argentine driver-license flow grants `canDrive=true`.
8. Confirm non-Argentine driver-license outcomes stay on the manual driver-license fallback path.

### Local development options

1. Tunnel mode (full webhook path):
   - Expose the API publicly with Cloudflare Tunnel or ngrok.
   - Point Didit webhook destination to `/verification/kyc/webhooks/didit`.
2. Polling mode (faster local iteration):
   - Create sessions normally.
   - Use status and decision retrieval paths while iterating.
   - Trigger console test webhooks only when validating webhook behavior.

### Webhook setup in local (ngrok or Cloudflare Tunnel)

1. Start your API locally on port 3007.
2. Expose your API with one of these options:
   - ngrok:
     - Install ngrok and authenticate once.
     - Run: `ngrok http 3007`
     - Copy the HTTPS forwarding URL (example: `https://abc123.ngrok-free.app`).
   - Cloudflare Tunnel:
     - Run: `cloudflared tunnel --url http://localhost:3007`

---

## 2.1 Carpoolear (External Reputation Import)

Status in codebase: optional driver reputation import behind the `externalReputationImport` feature flag.

### Setup steps

1. Confirm the upstream API base URL and whether your environment requires a bearer token.
2. Add env vars:
   - `CARPOOLEAR_API_BASE_URL`
   - `CARPOOLEAR_API_TOKEN` if required by the provider
   - `EXTERNAL_REPUTATION_IMPORT_COOLDOWN_SECONDS`
3. Keep the PostHog `externalReputationImport` flag disabled until KYC, name matching, and duplicate-profile handling are verified in staging.
4. Test import with a KYC-complete user. The API requires the verified Car profile name to match the Carpoolear display name before storing reviews.

### Operational notes

- `/driver/external-reputation/import` has an in-process per-user/provider/email cooldown to protect the upstream API. Use a shared Redis-backed limiter before scaling to multiple API replicas.
- If the Carpoolear search response exposes emails, the client requires an exact normalized email match. If it does not expose emails, a single unambiguous search result is required.
- Imported trip count is based on distinct rated trip IDs when Carpoolear ratings include trip IDs; otherwise it falls back to provider rating counters.
  - Copy the generated HTTPS URL.

3. Build the Didit webhook URL:
   - `<public-https-url>/verification/kyc/webhooks/didit`
4. Keep the tunnel process running while testing webhooks.
5. If the tunnel URL changes, update the webhook URL in Didit Console.

### How to configure webhook in Didit Console

1. Open Didit Console.
2. Select the Application used by your local API credentials.
3. Go to API and Webhooks.
4. Set webhook destination URL to:
   - `https://<your-public-url>/verification/kyc/webhooks/didit`
5. Save changes.
6. Copy or confirm the Webhook Secret Key and set the same value in `DIDIT_WEBHOOK_SECRET`.
7. Send a test webhook from Didit Console to validate connectivity.

### Webhook validation quick check

1. Didit Console test webhook should return HTTP 200.
2. API should reject bad signatures with HTTP 401.
3. API should accept valid signatures using `x-signature-v2` (or fallback to `x-signature-simple`).
4. At least one `Approved` and one `Declined` test webhook should be processed without server errors.

### Notes

- Webhook signature supports `x-signature-v2` first, then `x-signature-simple` fallback.
- Timestamp freshness is enforced (5-minute window).
- For terminal statuses, server logic can retrieve decision data even when webhook payloads are minimal.
- Native SDK tests require development builds (not Expo Go).

---

## 3. Resend (Email OTP + Campaigns Foundation)

Status in codebase: active API integration for email verification OTP delivery with persistent OTP audit records and sender fallback for local development.

Selected provider decision: Resend is the chosen hosted email provider for auth emails. Better Auth Infrastructure email remains optional and is not required for this repository.

### Setup steps

1. Create a Resend account.
2. For local development, verify a sender email in Resend (your personal email can be used if Resend accepts it).
3. For production, plan a verified sending subdomain under your Cloudflare-managed domain (for example `mail.yourdomain.com`).
4. Generate API key.
5. Add env vars:
   - `EMAIL_OTP_PROVIDER=console` for local dry runs, or `resend` for real sends.
   - `EMAIL_OTP_FROM=<verified-from-address>` or `RESEND_FROM_EMAIL=<verified-from-address>`
   - `EMAIL_OTP_LENGTH=6`
   - `EMAIL_OTP_TTL_SECONDS=600`
   - `EMAIL_OTP_RESEND_COOLDOWN_SECONDS=60`
   - `EMAIL_OTP_MAX_ATTEMPTS=5`
   - `RESEND_API_KEY=<re_...>`
   - `RESEND_WEBHOOK_SECRET=<signing-secret>` (for webhook verification once enabled)
6. Restart API.
7. Use authenticated endpoints:
   - `POST /auth/email/send-otp`
   - `POST /auth/email/verify-otp`
8. Validate with Resend test recipients when needed (`delivered@resend.dev`, `bounced@resend.dev`, `complained@resend.dev`, `suppressed@resend.dev`).

### Notes

- OTP records are persisted in `email_otp_verifications` with expiry, attempts, delivery status, and provider message IDs for auditability.
- If `EMAIL_OTP_PROVIDER=resend` but required sender credentials are missing, the flow falls back to console logging for local development.
- Better Auth verification and reset-password emails use the same Resend-backed sender settings.
- Production should not rely on a personal sender; move to a verified domain/subdomain before enabling live OTP traffic.
- For campaigns, prefer Resend Segments + Broadcasts (dashboard-first, API-triggerable later). Avoid the deprecated Audiences API for new work.

---

## 4. Legacy Payment Providers (Not Default)

Status in codebase: Mercado Pago payment helpers and a stubbed Stripe fallback adapter remain for
historical cleanup, but they are not part of the planned payment stack. Mercado Pago OAuth is allowed
only for best-effort identity validation before Didit fallback.

### Current stance

1. Do not configure Stripe or Mercado Pago for new payment environments.
2. Use dLocal payins and payouts for new payment work.
3. Keep legacy code isolated under `packages/integrations` until it is removed in a dedicated cleanup.
4. The legacy Mercado Pago checkout endpoint returns `410 Gone`; use `POST /payments/create` instead.
5. Mercado Pago OAuth identity validation uses `MERCADO_PAGO_OAUTH_ENV=sandbox` locally/staging,
   PKCE, and `test_token: 'true'` during sandbox token exchange. It must never store raw DNI values,
   OAuth tokens, or full provider identity payloads. It is not used for driver license
   verification; that path stays on the Didit driver-license workflow.
6. Mercado Pago OAuth returns to the API callback URL, which renders a small browser completion page.
   The app confirms completion by polling the attempt status endpoint after the browser closes.

### Notes

- Historical migrations and enum values may still include `mercado_pago` and `stripe` so old records remain readable.
- Do not add new payment flows that depend on Stripe or Mercado Pago.

---

## 5. WhatsApp (Deep-link Contact)

Status in codebase: active link builder for `wa.me` deep links.

### Setup steps

1. Decide if you will use standard WhatsApp deep links or WhatsApp Business API later.
2. For current implementation, set base URL:
   - `WHATSAPP_BASE_URL=https://wa.me`
3. Ensure driver/rider phone numbers are stored in international format.
4. Test generated link opening from app/web.

### Notes

- No API key is required for current deep-link implementation.
- If you later migrate to Business API, add a new provider adapter and secrets.

---

## 6. Manual Transfer (Banking Rails)

Status in codebase: active instructions adapter for transfer-based flows.

### Setup steps

1. Choose receiving bank account for manual transfers.
2. Add env vars:
   - `MANUAL_TRANSFER_ALIAS`
   - `MANUAL_TRANSFER_CBU`
3. Define support process for proof-of-payment review.
4. Test transfer instructions rendering in checkout fallback/manual paths.

### Notes

- This is not an API provider integration.
- Keep alias/CBU consistent across app and support operations.

---

## 7. Expo Push Notifications

Status in codebase: adapter scaffold exists; currently returns accepted mock response.

### Setup steps

1. Create or reuse Expo project.
2. Generate Expo access token.
3. Add env var:
   - `EXPO_ACCESS_TOKEN`
4. Keep token available for when real Expo push send call is wired.

### Notes

- Current implementation logs and returns a synthetic ticket ID.
- Do not rely on push delivery until API call to Expo service is implemented.

---

## 8. Upstash Redis (Shared API Ephemeral State)

Status in codebase: active Upstash Redis integration powers auth token storage and API rate limiting state.

### Setup steps

1. Create an Upstash Redis database.
2. Add env vars:
   - `REDIS_URL`
   - `REDIS_TOKEN`
3. Restart API.
4. Validate auth flow:
   - Login (`/auth/login`)
   - Refresh (`/auth/refresh`)
   - Logout (`/auth/logout`)
5. Validate API throttling behavior:
   - `POST /auth/phone/send-otp` returns `429` after repeated attempts in the same window.
   - `POST /api/waitlist/signup` returns `429` after repeated attempts in the same window.

### Notes

- Keep Redis usage focused on short-lived, cross-request state (rate limits, fan-out, dedupe), not durable business records.
- Production should store `REDIS_TOKEN` as a secret and keep network exposure minimized.

---

## 9. Railway (Selected API Infrastructure)

Status in codebase: selected API hosting provider with Nixpacks Bun deployment, healthcheck support, and pre-deploy migrations.

### Setup steps

1. Create a Railway project and connect this repository.
2. Create API service from repository root and use config-as-code (`railway.json`).
3. Add a PostGIS-capable database service (PostGIS template).
   - Reference private `DATABASE_URL` from the API service.
   - Avoid `DATABASE_PUBLIC_URL` for app-to-database traffic because public TCP proxy traffic creates network egress charges.
4. Add Redis:
   - Cheapest rollout: keep Upstash until Railway Redis is needed, or
   - Use Railway Redis and set `REDIS_URL` only (no token).
5. Generate Railway public domain for API.
6. Configure API service variables:
   - `NODE_ENV=production`
   - `DATABASE_URL` from PostGIS service variable reference
   - `DATABASE_POOL_MAX=5`
   - `JWT_ACCESS_SECRET`
   - `JWT_REFRESH_SECRET`
   - `CORS_ORIGIN`
   - `DIDIT_API_KEY`
   - `DIDIT_WORKFLOW_ID`
   - `DIDIT_WEBHOOK_SECRET`
   - `DIDIT_API_BASE_URL`
   - `DIDIT_CALLBACK_URL`
   - `DLOCAL_PAYINS_X_LOGIN`
   - `DLOCAL_PAYINS_X_TRANS_KEY`
   - `DLOCAL_PAYINS_SECRET_KEY`
   - `DLOCAL_PAYINS_NOTIFICATION_URL`
   - `DLOCAL_PAYINS_CALLBACK_URL`
   - `DLOCAL_PAYOUTS_CLIENT_ID`
   - `DLOCAL_PAYOUTS_CLIENT_SECRET`
   - `DLOCAL_PAYOUTS_NOTIFICATION_URL`
   - `POSTHOG_KEY`
   - `POSTHOG_HOST`
   - `POSTHOG_DEBUG`
   - `POSTHOG_DISABLED`
   - `POSTHOG_ENABLE_EXCEPTION_AUTOCAPTURE`
   - `REDIS_URL`
   - `REDIS_TOKEN` (only if using Upstash REST mode)
7. Confirm API listens on Railway `PORT` (already supported via env fallback in code).
8. Deploy and confirm:
   - Healthcheck `GET /health`
   - OpenAPI UI `GET /docs`
   - Pre-deploy migration execution succeeds.
9. Update provider dashboards using Railway API domain:
   - dLocal webhook: `/webhooks/dlocal`
   - Didit webhook: `/verification/kyc/webhooks/didit`

### Cheapest-plan notes

- Start with one API replica and one region only.
- Keep the API database pool small at launch (`DATABASE_POOL_MAX=5`). Total possible database connections are roughly `pool max * API replicas`, plus pre-deploy migrations.
- Avoid extra always-on services (workers, Grafana, Prometheus) at launch.
- Use private networking variables for Railway-internal DB/Redis traffic.
- Set a compute usage email alert and hard usage limit in Railway workspace usage settings.
- Do not enable serverless sleep for production webhook-heavy API unless delayed first-hit behavior is acceptable.
- If Railway Redis is used, set `REDIS_URL` only and leave `REDIS_TOKEN` empty. The API supports standard Redis for refresh tokens and rate limits.

---

## 10. PostHog / BossHawk (Analytics, Error Tracking, Feature Flags)

Status in codebase: active integration across API (`posthog-node`), app (`posthog-react-native`), and marketing web (`posthog-js` + `@posthog/react`).

### Setup steps

1. Create a PostHog Cloud project (free tier) and choose region:
   - US host: `https://us.i.posthog.com`
   - EU host: `https://eu.i.posthog.com`
2. Copy your project token from PostHog project settings.
3. Add API env vars:
   - `POSTHOG_KEY`
   - `POSTHOG_HOST`
   - `POSTHOG_DEBUG`
   - `POSTHOG_DISABLED`
   - `POSTHOG_ENABLE_EXCEPTION_AUTOCAPTURE`
   - `POSTHOG_PERSONAL_API_KEY` (optional)
4. Add app (Expo) env vars:
   - `EXPO_PUBLIC_POSTHOG_KEY`
   - `EXPO_PUBLIC_POSTHOG_HOST`
   - `EXPO_PUBLIC_POSTHOG_DISABLED`
   - `EXPO_PUBLIC_POSTHOG_DEBUG`
5. Add marketing web env vars:
   - `VITE_PUBLIC_POSTHOG_TOKEN`
   - `VITE_PUBLIC_POSTHOG_HOST`
   - `VITE_PUBLIC_POSTHOG_DISABLED`
   - `VITE_PUBLIC_POSTHOG_DEBUG`
6. Restart services after env changes:
   - `bun --cwd api run dev`
   - `bun --cwd app run dev`
   - `bun --cwd web run dev`
7. Production config is blueprint-ready but not auto-deployed:
   - `render.yaml` keeps `autoDeployTrigger: off`.
   - `POSTHOG_KEY` is marked `sync: false` and must be set in Render before a manual deploy.
   - `POSTHOG_DISABLED=false` means analytics turns on once `POSTHOG_KEY` is present.
8. In PostHog project settings:
   - Enable web exception autocapture for web SDK.
   - Validate error tracking settings for mobile and node pipelines.
9. Create the single feature flag matching the shared key used in code:
   - `busTrips`

### Notes

- Free-tier references (subject to provider updates):
  - Product analytics: 1M events/month
  - Error tracking: 100K exceptions/month
  - Logs: 50GB/month
  - Session replay: 5K recordings/month
- Current implementation keeps session replay and logs disabled by default to control cost and privacy scope.
- `busTrips` is the only PostHog rollout control. Trips, KYC, and payments should emit analytics
  without being gated by PostHog feature flags.
- API, app, and web events include an `environment` property so dashboards can filter development
  traffic away from production traffic in the same PostHog project.
- Feature flags are rollout/experimentation controls, not authorization checks.
- Keep all secrets and PII out of event properties (tokens, passwords, KYC raw payloads, bank details).

### Verification checklist

1. API emits events for auth, trips, payments, and verification flows.
2. App emits sign-in and request-failure events and tracks screens.
3. Web emits waitlist form events; only `busTrips` boolean flag is evaluated in API/app/web with safe defaults.
4. Feature flags resolve in API/app/web with safe defaults when unavailable.
5. Exceptions appear in PostHog error tracking for controlled test errors.

---

## 11. Better Auth + Social + Phone Verification (Core Authentication)

Status in codebase: active backend integration with Better Auth mounted in Elysia, compatibility auth routes under `/auth/*`, Twilio Verify OTP helpers, and Telegram OIDC helper.

### Setup steps

1. Configure Better Auth core vars:
   - `BETTER_AUTH_SECRET` (32+ chars, high entropy)
   - `BETTER_AUTH_URL` (API origin, example `http://localhost:3007`)
   - `BETTER_AUTH_BASE_PATH` (default `/api/auth`)
   - `BETTER_AUTH_TRUSTED_ORIGINS` (comma-separated app/web origins)
2. Google OAuth setup:
   - Create OAuth clients for web, iOS, and Android in one Google Cloud project.
   - Add env vars:
     - `GOOGLE_CLIENT_ID`
     - `GOOGLE_CLIENT_SECRET`
     - `GOOGLE_WEB_CLIENT_ID`
     - `GOOGLE_IOS_CLIENT_ID`
     - `GOOGLE_ANDROID_CLIENT_ID`
3. Apple Sign In setup:
   - Configure Sign in with Apple in Apple Developer.
   - Add env vars:
     - `APPLE_CLIENT_ID`
     - `APPLE_CLIENT_SECRET`
     - `APPLE_TEAM_ID`
     - `APPLE_KEY_ID`
     - `APPLE_PRIVATE_KEY`
4. Telegram OIDC setup (new flow, not legacy widget):
   - Create/select bot in BotFather.
   - Register Allowed URLs (app/web callback URLs).
   - Add env vars:
     - `TELEGRAM_CLIENT_ID`
     - `TELEGRAM_CLIENT_SECRET`
     - `TELEGRAM_REDIRECT_URI`
     - `TELEGRAM_SCOPE` (default `openid profile phone`)
5. Twilio Verify setup (SMS + WhatsApp):
   - Create Verify Service in Twilio.
   - Add env vars:
   - `PHONE_OTP_BACKEND` (`twilio_verify` or `better_auth`, default `twilio_verify`)
     - `TWILIO_ACCOUNT_SID`
     - `TWILIO_AUTH_TOKEN`
     - `TWILIO_VERIFY_SERVICE_SID`
     - `TWILIO_VERIFY_DEFAULT_CHANNEL` (`sms` or `whatsapp`)
6. Restart the API after env updates.
7. Validate auth endpoints:
   - `GET /auth/google`
   - `GET /auth/apple`
   - `GET /auth/telegram`
   - `GET /auth/telegram/callback`
   - `POST /auth/phone/send-otp`
   - `POST /auth/phone/verify`

### Notes

- Telegram OIDC can return `phone_number` only when the user grants the `phone` scope.
- Even with Telegram phone scope, keep Twilio OTP for fallback and stronger proof-of-possession flows.
- Google/Apple email does not replace phone verification for trust-critical actions.
- Apple may only provide email/name on first consent; persist those values when first received.
- OTP send endpoint (`/auth/phone/send-otp`) is rate-limited with Redis-backed state to keep limits consistent across API replicas.
- `PHONE_OTP_BACKEND=twilio_verify` uses requested channel (`sms` or `whatsapp`) per request.
- `PHONE_OTP_BACKEND=better_auth` bridges through Better Auth phone plugin and uses `TWILIO_VERIFY_DEFAULT_CHANNEL`.

---

## 12. API Ninjas Cars Catalog (Profile Car Selector Data)

Status in codebase: backend catalog integration is active for make/model selection data with local DB persistence and read endpoints.

### Setup steps

1. Confirm your API Ninjas plan includes modern Cars API endpoints:
   - `/v1/carmakes`
   - `/v1/carmodels`
2. Add env vars:
   - `API_NINJAS_API_KEY`
   - `API_NINJAS_BASE_URL` (default: `https://api.api-ninjas.com/v1`)
3. Restart the API.
4. Run catalog import manually:
   - Canonical make/model import: `bun --cwd api run catalog:import`
5. Optional year enrichment tuning:
   - `bun --cwd api run catalog:import --year=2024`
   - `bun --cwd api run catalog:import --year=2020 --delayMs=150`
6. Verify endpoints:
   - `GET /car-catalog/makes`
   - `GET /car-catalog/models?makeId=<uuid>`
   - `GET /car-catalog/models?make=<make-name>`
   - `GET /car-catalog/models/<modelId>/years`

### Notes

- API key is server-side only; do not expose it as an Expo public variable.
- App and web clients read local DB catalog data after import.
- Model-year availability is optional enrichment; import specific years when you need model year lists in selectors.
- Do not use deprecated `/v1/cars`; use `/v1/carmakes` and `/v1/carmodels`.

---

## Recommended setup order

1. Railway API service + PostGIS + core env
2. Better Auth + Google + Apple + Telegram + Twilio Verify
3. Redis mode decision (Upstash REST vs Railway Redis)
4. dLocal (primary payments and payouts)
5. Didit (KYC compliance flow)
6. Resend (OTP communications)
7. Manual transfer + WhatsApp (operational fallback)
8. PostHog / BossHawk (analytics, errors, feature flags)
9. API Ninjas car catalog import
10. Expo push
11. Chat security keys + R2 attachment storage

## Final verification checklist

Fast local replay check before hitting real sandboxes:

- Run `bun run test:providers` to validate the current dLocal and Didit webhook routes plus their signature helpers without relying on live provider traffic.

1. API boots without env parse errors.
2. `POST /payments/create` creates a dLocal payment.
3. dLocal webhook reaches API and validates signature.
4. Didit session can be created and webhook accepted.
5. OTP sends through Resend in test mode.
6. WhatsApp links open correctly.
7. Auth login/refresh/logout succeeds with Redis config.
8. PostHog events, exceptions, and feature flags resolve as expected.
9. Railway usage limits and alerts are configured.
10. Google/Apple/Telegram auth start endpoints return valid authorization URLs.
11. Twilio Verify SMS and WhatsApp OTP send/verify flows pass with test numbers.

---

## 13. Secure Chat (Booking Threads, Encryption, Retention, Legal Access)

Status in codebase: initial secure chat backend implementation is active with encrypted-at-rest message storage, admin decrypt endpoint, legal export endpoint, and booking-scoped retention policy hooks.

### Setup steps

1. Configure chat encryption keys:
   - `CHAT_MASTER_KEYS_JSON` (JSON map of key version to base64 32-byte key)
   - `CHAT_ACTIVE_KEY_VERSION` (current key version for new messages)
2. Configure retention period:
   - `CHAT_RETENTION_DAYS` (default 90)
3. Configure Railway Storage Bucket values for chat attachments:
   - `CHAT_STORAGE_BUCKET`
   - `CHAT_STORAGE_PUBLIC_BASE_URL`
   - `CHAT_STORAGE_SIGNED_URL_TTL_SECONDS`
4. Run database migration:
   - `bun --cwd api run db:migrate`
5. Ensure at least one internal admin role exists in `user_roles` table (`role=admin`).
6. Validate routes:
   - `POST /chat/bookings/:bookingId/messages`
   - `GET /chat/bookings/:bookingId/messages`
   - `POST /chat/bookings/:bookingId/attachments/upload-ticket`
   - `POST /chat/admin/messages/:messageId/decrypt`
   - `POST /chat/admin/bookings/:bookingId/export`
7. Validate websocket subscriptions:
   - `GET ws(s)://<api-host>/ws/chat/:bookingId`

### Notes

- Message payloads are stored encrypted with AES-256-GCM and key version metadata.
- This is not end-to-end encryption; admin/legal flows can decrypt when authorized.
- Admin decrypt and legal export actions require a reason and are audited.
- Retention cleanup runs lazily on chat read/write operations when booking retention has expired.
- Use TLS-terminated deployments only; expose websocket endpoint via WSS in production.

---

## 14. Trip Navigation Deep Links (Google Maps, Waze, Apple Maps)

Status in codebase: reusable navigation button components are available in the Expo app for opening trip destinations in map providers.

### Recommended approach (Expo 2026)

- Primary: `react-native-map-link` for installed app detection and native app launch behavior.
- Comparison: `expo-linking`-only button variant for no-extra-abstraction deep linking.

### Setup steps

1. Install app dependencies:
   - `bun --cwd app add react-native-map-link expo-linking`
2. Use the reusable component in trip UI:
   - `app/src/components/NavigationButton.tsx`
3. Optional comparison component (expo-linking only):
   - `app/src/components/NavigationButton.expo-linking.tsx`

### Notes

- iOS: Google Maps, Waze, and Apple Maps options.
- Android: Google Maps and Waze options.
- Web: provider web URLs are used for Google Maps, Waze, and Apple Maps.
- Pass origin coordinates when available to improve route quality.

---

## 15. Chatwoot Support Integration (Dashboard + End-User Support Threads)

Status in codebase: initial backend integration is active with Chatwoot adapter utilities, API support routes, and webhook intake.

### Scope in this phase

- Keep booking rider-driver chat separate from support chat.
- Use Chatwoot Application API for backend contact/conversation orchestration.
- Use Chatwoot Client API bootstrap data for authenticated end-user support chat.
- Keep n8n and Discord as optional downstream automations for later phases.

### Setup steps

1. Configure Chatwoot API server settings:
   - `CHATWOOT_BASE_URL`
   - `CHATWOOT_ACCOUNT_ID`
   - `CHATWOOT_API_ACCESS_TOKEN`
   - `CHATWOOT_API_INBOX_ID`
2. Configure client bootstrap settings:
   - `CHATWOOT_CLIENT_INBOX_IDENTIFIER`
   - `CHATWOOT_CLIENT_HMAC_TOKEN` (optional, for `identifier_hash` support)
3. Configure webhook validation when available:
   - `CHATWOOT_WEBHOOK_SECRET` (optional)
4. Verify API routes:
   - `POST /support/chatwoot/bootstrap`
   - `POST /support/chatwoot/conversations`
   - `POST /webhooks/chatwoot`
5. Register Chatwoot account webhook subscriptions for support events (for example conversation and message lifecycle events).

### Notes

- If Chatwoot webhook signature behavior differs across deployment modes, keep signature validation optional and enforce strict payload validation plus endpoint isolation.
- Chatwoot CLI is intended for operational scripts and troubleshooting, not runtime API delivery.

---

## 16. Evolution API (Waitlist Discovery WhatsApp)

Status in codebase: active for initial waitlist lead communication (`POST /api/waitlist/signup`) with one automatic welcome message and manual conversation continuation in Evolution Manager.

### Setup steps

1. Copy environment template and define secrets:
   - `cp .env.example .env`
2. Set Evolution vars in `.env`:
   - `EVOLUTION_SERVER_PORT=8085`
   - `EVOLUTION_SERVER_URL=http://localhost:8085`
   - `EVOLUTION_API_KEY=<strong-random-value>`
   - `EVOLUTION_INSTANCE_NAME=car-waitlist`
   - `EVOLUTION_SEND_ENABLED=true`
3. Ensure local services are reachable:
   - `bun run stack:check`
4. Open manager dashboard:
   - `http://localhost:8085/manager`
5. Create/connect the same instance configured in `EVOLUTION_INSTANCE_NAME` and scan the QR code.
6. Start backend:
   - `bun --cwd api run dev`
7. Submit a lead signup:
   - `POST /api/waitlist/signup`
   - body: `{ "name": "Lucia", "phone": "+54 9 ...", "city": "Rosario" }`

### How backend sends messages to Evolution API

- Endpoint used by API:
  - `POST /message/sendText/{instance}`
- Headers:
  - `apikey: <EVOLUTION_API_KEY>`
  - `content-type: application/json`
- Body:
  - `{ "number": "549...", "text": "..." }`

### Notes

- `waitlist_contacts` stores every lead even if WhatsApp send fails.
- `first_message_sent=false` means manual follow-up is required.
- If a phone signs up again and first message already sent, backend updates contact data without sending a duplicate welcome.

### Basic security recommendations

1. Put Evolution and API behind HTTPS reverse proxy in production.
2. Restrict `/manager` access by IP allowlist, VPN, or proxy auth.
3. Keep Postgres and Redis private (no public ingress to `5432` or `6379`).
4. Rotate `EVOLUTION_API_KEY` if leaked and re-provision instances if needed.
