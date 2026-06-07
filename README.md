# Car

A long-distance carpooling monorepo focused on Argentina.

This repository is a low-cost, free-first initial setup designed to maximize code sharing between mobile and web while keeping backend modules ready for trust, safety, payments, and geospatial growth.

## Base References Used

- Main UI and mobile/web baseline inspiration: https://github.com/adrianhajdin/uber
- Argentina domain and product logic reference:
  - Frontend: https://github.com/STS-Rosario/carpoolear
  - Backend: https://github.com/STS-Rosario/carpoolear_backend

## Product Documentation Workflow

Design exports and Mermaid user flows now live under `docs/`.

- Workflow guide: `docs/README.md`
- Flow template and examples: `docs/user-flows.md`
- Exported screen assets: `docs/screens/`

Run `bun run docs:images` after exporting screens from Paper to keep image sizes reasonable before committing changes.

## Monorepo Structure

- `app`: Expo application for mobile and web (Expo Router, TanStack Query, NativeWind, Zustand, RHF + Zod, MapLibre web adapter, Expo notifications).
- `api`: Elysia + Bun backend (Drizzle, PostgreSQL/PostGIS, Upstash Redis-compatible token store abstraction, JWT + refresh tokens, OpenAPI, WebSockets).
- `web`: Vite + React + Tailwind marketing site, deployable to Cloudflare Pages.
- `packages/shared`: Zod schemas, shared TS types, API contracts, business utils.
- `packages/ui`: Shared React Native + web components with NativeWind classes.
- `packages/integrations`: Argentina-specific integrations and provider adapters.

The app supports 4 languages (Argentine Spanish default + English, Brazilian Portuguese, Russian) with a language switcher in Profile → Settings.

**Marketing site (`web/`)**: Currently out of scope for full i18n. The Vite marketing site does not yet participate in the translation system. When we expand to it, we will either share the locale modules from `@car/shared` or maintain a minimal parallel set for marketing copy.

### Directory mapping note

The original planning prompt used `apps/mobile-web`, `apps/api`, and `apps/marketing`.
This repository intentionally uses root-level folders per the latest project decision:

- `app` = `apps/mobile-web`
- `api` = `apps/api`
- `web` = `apps/marketing`

## Root Tooling

- mise (tool version manager and task runner)
- Bun workspaces
- Turborepo
- TypeScript strict mode
- ESLint + Prettier
- Husky + lint-staged
- Local PostgreSQL 17 + PostGIS on port 5433
- Local Redis 7

## Quick Start

### 1. Prerequisites

- mise
- Local PostgreSQL 17 with PostGIS extension enabled on port 5433
- Local Redis 7

Install project tools with mise:

```bash
mise install
```

### 2. Install dependencies

```bash
bun install
```

### 3. Create environment file

```bash
cp .env.example .env
```

The initial admin backoffice scaffold is now feature-flagged. Keep `ADMIN_ENABLED=false`
until the admin host, cookies, and first admin user are configured.

### 4. Verify local infrastructure

Ensure your local PostgreSQL and Redis services are running, then validate readiness:

```bash
bun run stack:check
```

or run the bootstrap shortcut:

```bash
bun run dev:bootstrap
```

`dev:bootstrap` validates local infrastructure and runs API migrations.

Expected local services:

- PostgreSQL 17 + PostGIS (`localhost:5433`)
- Redis (`localhost:6379`)
- Evolution API is optional in local mode (`EVOLUTION_SEND_ENABLED=false` by default)

### 5. Start all apps

```bash
bun run dev
```

Turbo runs:

- `app` (Expo)
- `api` (Elysia)

The Expo task runs in development build mode and is marked interactive in Turbo, so shortcuts such as `i` are forwarded to Expo. If a development build is already installed on the iOS simulator, opening it manually should connect to the running Metro server on port 8083. If no development build is installed yet, run one of the native commands below first.

You can also run each service directly:

```bash
bun run app:dev
bun run dev:app
bun run dev:app:web
bun run dev:ios
bun run dev:ios:simulator
bun run dev:ios:clean
bun run dev:ios:device
bun run dev:android
bun run dev:android:device
bun run dev:api
bun run dev:web
bun run dev:demo
bun run build:demo
bun run serve:demo
bun run dev:waitlist
```

`bun run app:dev`, `bun run dev:app:web`, and `bun run dev:web` start the actual Expo web app against a live API when one is configured. `bun run dev:demo` starts the static demo site with fixture data and the desktop showcase shell. `bun run dev:waitlist` is the legacy Vite waitlist site.

For a real installed app on a simulator or physical device, use the native run commands above instead of Expo Go. The first run will generate local `ios/` and `android/` folders via Expo prebuild and install a development build on the selected target.

`bun run dev:ios`, `bun run dev:ios:simulator`, and `bun run dev:ios:clean` match the davar workflow and use plain Expo iOS commands (`expo run:ios` and `expo run:ios --no-build-cache` after prebuild). `bun run dev:ios:device` uses Expo iOS with `--device` for explicit physical iPhone selection and requires Apple code signing in Xcode.

Important note for local simulator builds: Apple Sign-In capability can force code signing even on simulator. In this repository it is opt-in with `IOS_ENABLE_APPLE_SIGN_IN=true` (default `false` in `.env.example`) so local simulator runs can work without Apple certificates.

### Expo OTA updates (EAS Update)

JavaScript/asset updates ship through [EAS Update](https://docs.expo.dev/eas-update/introduction/) (`expo-updates`), not Microsoft CodePush. OTA is disabled in local dev until `EAS_PROJECT_ID` is set (from `eas init` in `app/`).

1. Copy `EAS_PROJECT_ID` into `.env` (see `.env.example`).
2. Run a native build on the matching channel (`production`, `preview`, or `development` — see `app/eas.json`).
3. Publish JS updates:

```bash
bun run app:update:prod          # production channel, no revision bump
bun run app:update:prod:bump     # bumps app/ota-revision.json and sets OTA_REVISION
```

`runtimeVersion` follows `appVersion` in `app/app.config.ts` — bump the store version when native code or config plugins change. Settings shows the store version and OTA revision (when baked into a published update).

**First-time enablement:** existing installs need a new EAS native build after `EAS_PROJECT_ID` is configured; merging this PR alone does not turn on OTA on devices already in the field.

## Deployment Strategy

The API keeps Railway as the primary provider today and adds Render as a ready backup deployment path.

- Railway remains the active production provider and rollback target.
- Render is configured from `render.yaml` as a continuously deployable backup API service.
- GitHub includes a manual `api-validation` workflow, and Render auto-deploy stays off until CI is intentionally enabled.

### Static demo on Cloudflare Pages

The Expo web app can also be built as a backend-free public demo for prospects. This mode is meant
for product walkthroughs, not production access control: the demo credentials and fixture data are
bundled into the static JavaScript and must never contain real secrets or real user data.

Static demo behavior:

- `EXPO_PUBLIC_DEMO_MODE=static` makes the app use a browser-only auth/session adapter and a static
  `apiRequest()` transport backed by shared demo fixtures.
- Demo mutations such as profile edits, bus bookings, sent messages, and created trips are stored in
  the visitor's `localStorage`.
- Profile -> Settings includes `Reset demo data`, which clears the visitor's local demo state and
  signs them out.
- Desktop web shows the real Expo app inside a phone-like simulator frame; mobile browsers use the
  full viewport.

Run the demo site locally:

```bash
# Hot reload while working on the demo UI (opens http://localhost:8083)
bun run dev:demo

# Production-like static build + local preview (opens http://localhost:4173)
bun run build:demo
bun run serve:demo
```

`bun run dev:web` is **not** the demo site. It starts the regular Expo web app and expects a backend unless you configure static demo env vars yourself.

Build only (same output Cloudflare Pages uses):

```bash
bun run build:demo
```

Deploy with Cloudflare Pages Git integration:

1. In Cloudflare, open Workers & Pages -> Create application -> Pages -> Connect to Git.
2. Select the private GitHub repository `edyhvh/car`.
3. Create the Pages project with production branch `main`.
4. Leave the root directory as the repository root / blank.
5. Set the build command to `bun --cwd app run build:demo`.
6. Set the build output directory to `app/dist`.
7. Set the build environment variable `BUN_VERSION=1.2.15`.
8. Optionally set `EXPO_PUBLIC_DEMO_MODE=static` and `EXPO_PUBLIC_POSTHOG_DISABLED=true` in Cloudflare for clarity; `build:demo` already sets both.
9. Share the Cloudflare Pages production or PR preview URL with one of the demo credentials below.

Cloudflare Pages automatically creates preview deployments for pull requests, so the `feat/demo`
branch can be validated from a hosted preview before merging. This path uses Cloudflare's Git
integration, not Wrangler Direct Upload, and does not require a Cloudflare API token, GitHub Actions
deployment secret, or public repository.

### Railway primary path

- Deployment file: `railway.json`
- Current operating model: one API replica, one region, low fixed cost first

Railway can deploy this monorepo with Nixpacks directly from `railway.json`. The service uses Bun build and start commands, so local and hosted workflows stay aligned without Docker.

Railway setup summary:

1. Create a Railway project and connect this repository.
2. Deploy the API service from the repository root using `railway.json`.
3. Provision a PostGIS-capable database and wire private `DATABASE_URL` via Railway service variable reference. Do not use `DATABASE_PUBLIC_URL` from the API service.
4. Configure the hosted auth, provider, and CORS env vars.
5. Run pre-deploy migrations through `railway.json`.
6. Verify `GET /health` and `GET /docs`.

### Render backup path

- Deployment file: `render.yaml`
- Validation gate: `.github/workflows/api-validation.yml` (manual-only while the app is in active development)
- Preview mode: manual Render Preview Environments triggered with `[render preview]` in the PR title
- Auto-deploy mode: off until CI is enabled

Render setup summary:

1. Create or sync a Render Blueprint from the repository-root `render.yaml` file.
2. Let the Blueprint provision the `car-api-backup` service plus its managed Postgres and Key Value resources.
3. Keep GitHub connected to Render, but leave `autoDeployTrigger: off` during active app development.
4. Run the `api-validation` GitHub Action manually when you need deployment confidence without turning on always-on CI.
5. When the app is ready for CI, re-enable `pull_request` and `push` triggers in `.github/workflows/api-validation.yml`, then change Render `autoDeployTrigger` to `checksPass`.
6. Open a pull request with `[render preview]` in the title whenever you want a disposable API preview environment.
7. Merge to `main` to trigger the production backup deploy after `api-validation` succeeds, once CI and Render auto-deploy are enabled.
8. Verify the resulting deployment from GitHub using the Render deployment status and the service URL.

Important notes for the Render path:

- The committed Blueprint provisions Render-managed backup and preview data stores. It does not mirror Railway production data automatically.
- Hosted overrides such as `CORS_ORIGIN`, `BETTER_AUTH_TRUSTED_ORIGINS`, custom-domain auth URLs, and real provider credentials should be set in the Render Dashboard after the initial sync.
- The API can now derive `BETTER_AUTH_URL` from Render's default external URL when no explicit hosted auth URL is configured.
- Render Preview Environments require a Pro plan or higher, so keep them manual and use them only when the cost is justified.
- Cutover from Railway still requires an explicit data export/import, provider callback URL review, DNS update, and rollback decision.

### Cost control recommendations (cheap-first)

1. Keep one API instance and one region on both providers until metrics justify more.
2. Keep `DATABASE_POOL_MAX=5` at launch; raise it only after connection pressure shows up in metrics.
3. Leave Render preview environments in manual mode so preview infrastructure only exists when a PR explicitly requests it.
4. Add extra always-on observability services only when real traffic justifies cost.
5. Treat Railway as the active path and Render as the ready backup path until you explicitly run a data migration and cutover.

## App-Specific Commands

### `app` (mobile + web user app)

```bash
bun run app:dev
bun run dev:app:web
bun --cwd app run dev
bun --cwd app run dev:web
bun --cwd app run prebuild
bun --cwd app run android
bun --cwd app run android:device
bun --cwd app run ios
bun --cwd app run ios:device
```

### `api` (backend)

```bash
bun --cwd api run dev
bun --cwd api run catalog:import
bun --cwd api run db:generate
bun --cwd api run db:migrate
```

### `web` (marketing)

```bash
bun --cwd web run dev
bun --cwd web run build
```

### Monorepo quality gates

```bash
bun run lint
bun run typecheck
bun run build
```

### Testing commands

```bash
bun run test:unit
bun run test:providers
bun run test:api
bun run test:app
bun run test:api:integration
bun run test:api:integration:local
bun run test:api:integration:stack
bun run test:prod-like
bun run test:prod-like:stack
bun run test:e2e:web
bun run test:e2e:native
```

### Stack readiness checks

```bash
bun run stack:check
bun run stack:check:test
bun run stack:check:full
```

Production-like test environment details live in `testing/README.md`.

## Environment Variables

See `.env.example` for full list.

### Better Auth setup

- The API is the Better Auth server and mounts the canonical auth handler at `/api/auth`.
- The Expo app now uses the Better Auth client with the Expo integration and SecureStore-backed session cookies.
- Set `BETTER_AUTH_SECRET` to a strong 32+ character secret.
- Keep `BETTER_AUTH_URL` pointed at the API origin and `BETTER_AUTH_BASE_PATH=/api/auth` unless you intentionally change the mount path.
- For Expo, `EXPO_PUBLIC_BETTER_AUTH_URL` should point at the full auth base URL, for example `http://localhost:3007/api/auth` in local development.
- `BETTER_AUTH_TRUSTED_ORIGINS` should include your web origins; the server also adds the Expo app scheme and development `exp://` origins.
- `BETTER_AUTH_SECURE_COOKIES` is the explicit override for cookie security. Recommended values: `false` in local dev and automated tests, `true` in production.
- `BETTER_AUTH_COOKIE_DOMAIN` is optional and should only be set in production when you intentionally share auth cookies across subdomains such as `app.example.com` and `api.example.com`.
- Google and Apple providers are enabled only when their env vars are present.
- Apple sign-in should remain disabled in production until you have valid Apple credentials and an HTTPS callback domain configured.
- Selected auth email provider: Resend for hosted environments, with console fallback kept for local development.

### Chatwoot support integration

- Phase 1 uses Chatwoot Application API for backend orchestration and Chatwoot Client API for end-user support chat.
- Configure `CHATWOOT_BASE_URL`, `CHATWOOT_ACCOUNT_ID`, `CHATWOOT_API_ACCESS_TOKEN`, and `CHATWOOT_API_INBOX_ID` to enable backend conversation creation.
- Configure `CHATWOOT_CLIENT_INBOX_IDENTIFIER` (and optionally `CHATWOOT_CLIENT_HMAC_TOKEN`) to bootstrap authenticated client chat sessions.
- Configure `CHATWOOT_WEBHOOK_SECRET` only if webhook signature validation is enabled in your Chatwoot deployment.
- New API routes in this phase:
  - `POST /support/chatwoot/bootstrap`
  - `POST /support/chatwoot/conversations`
  - `POST /webhooks/chatwoot`

### Better Auth environment matrix

- Local development:
  - `NODE_ENV=development`
  - `BETTER_AUTH_URL=http://localhost:3007`
  - `EXPO_PUBLIC_BETTER_AUTH_URL=http://localhost:3007/api/auth`
  - `BETTER_AUTH_SECURE_COOKIES=false`
  - `EMAIL_OTP_PROVIDER=console`
  - Expo native development redirects are allowed automatically through the app scheme plus development `exp://` origins.
- Automated tests:
  - `NODE_ENV=test`
  - Use local URLs and `BETTER_AUTH_SECURE_COOKIES=false`
  - Keep OAuth credentials optional so unit tests do not depend on external providers.
  - Prefer console email OTP or mocked provider behavior.
- Production:
  - `NODE_ENV=production`
  - `BETTER_AUTH_URL` and `EXPO_PUBLIC_BETTER_AUTH_URL` must use HTTPS origins.
  - `BETTER_AUTH_SECURE_COOKIES=true`
  - Set `BETTER_AUTH_COOKIE_DOMAIN` only when you need cross-subdomain cookies.
  - Use real Google/Apple credentials and a verified sender/domain for auth emails.

### Development testing guidance

- Web app testing: use Expo web against the local API and verify sign-up, sign-in, sign-out, guarded routes, and persisted reload behavior.
- Native testing: use a development build, not Expo Go, so deep links and OAuth return flows behave like production.
- Email testing: start with `EMAIL_OTP_PROVIDER=console` for fast local iteration, then switch to Resend or Better Auth Infrastructure email only when sender configuration is ready.
- OAuth testing: keep providers hidden until credentials are configured; once enabled, validate Google locally first and treat Apple as HTTPS-only.
- Provider webhook replay testing: run `bun run test:providers` to validate the current dLocal and Didit webhook lanes without needing a live sandbox account or database-backed end-to-end setup.

### Email verification OTP with Resend

- Resend is the selected email delivery provider for auth emails in hosted environments.
- OTP endpoints (authenticated):
  - `POST /auth/email/send-otp`
  - `POST /auth/email/verify-otp`
- Local development:
  - Use `EMAIL_OTP_PROVIDER=console` to dry-run without live email delivery.
  - Switch to `EMAIL_OTP_PROVIDER=resend` once `RESEND_API_KEY` and either `RESEND_FROM_EMAIL` or `EMAIL_OTP_FROM` are configured.
- Production:
  - Use a verified sending domain/subdomain (recommended under Cloudflare DNS).
  - Do not depend on a personal sender address for production traffic.
  - Better Auth verification and reset-password emails now use the same Resend-backed sender configuration.

### Waitlist discovery with Evolution API

- Evolution API is optional in local development.
- When `EVOLUTION_SEND_ENABLED=false`, waitlist signups are still persisted and can be tested without running Evolution.
- If you enable Evolution locally, service port is `8085`.
- Embedded Manager dashboard runs at `http://localhost:8085/manager`.
- API endpoint for landing lead signup:
  - `POST /api/waitlist/signup`
  - waitlist body: `{ "source": "waitlist", "email": "...", "city": "..." }`
  - contact body: `{ "source": "contact", "name": "...", "email": "...", "phone": "...", "city": "..." }`

Lead emails are normalized to lowercase and stored once. Duplicate emails return `409` so the
landing page can tell the visitor they are already on the list. The API also validates payloads,
checks a hidden honeypot field, and applies a small per-IP/email in-memory rate limit. For production
campaign traffic, keep Cloudflare WAF/rate limiting enabled in front of the Pages project and API.

When a contact lead includes a phone number and Evolution sending is enabled, the API tries to send
one welcome WhatsApp message through Evolution API. If sending fails, the lead is still stored and
flagged for manual follow-up in discovery.

The waitlist video should be deployed as a small web asset or hosted from R2. Cloudflare Pages
currently limits a single site asset to 25 MiB, so do not deploy the original 100 MB source video as a
Pages asset. Set `VITE_WAITLIST_VIDEO_URL` to the optimized `/media/waitlist-background.mp4` asset or
to an R2/public CDN URL.

Keep the marketing/waitlist site and the logged-in web app as separate origins. The marketing domain
can stay on Cloudflare Pages, while launch CTAs should point to `VITE_APP_URL`, for example
`https://app.example.com`, where the Expo web app handles login and product routes. This keeps the
marketing deployment independent and avoids route conflicts when the app goes live.

### Waitlist local deployment steps

1. Copy env template and adjust secrets:

- `cp .env.example .env`

2. Ensure local Postgres and Redis are running:

- `bun run stack:check`

3. Start API:

- `bun --cwd api run dev`

4. Optional: open Evolution Manager (only if `EVOLUTION_SEND_ENABLED=true`):

- `http://localhost:8085/manager`

5. If using Evolution, in Manager create/connect the instance name from `EVOLUTION_INSTANCE_NAME` and scan the QR.
6. Submit lead signups to `POST http://localhost:3007/api/waitlist/signup`.
7. For the Vite waitlist page, set `VITE_API_BASE_URL=http://localhost:3007` when the API is not on
   the same origin as the Cloudflare Pages site.
8. Set `VITE_APP_URL` to the app web origin when adding launch/login buttons from marketing to the
   actual app.

### VPS deployment notes (minimal)

1. Expose only required ports publicly (`8085` for Evolution, API port for app access).
2. Put API and Evolution behind HTTPS reverse proxy (Nginx, Caddy, or Traefik).
3. Keep Postgres (`5432`) and Redis (`6379`) private to the server network.

### Basic security recommendations

1. Use long random values for `EVOLUTION_API_KEY`, `BETTER_AUTH_SECRET`, JWT secrets, `CHAT_MASTER_KEYS_JSON`, `PII_ENCRYPTION_KEYS_JSON`, and `PII_HASH_KEY`.
2. Restrict `http://<host>:8085/manager` with firewall allowlist, VPN, or reverse-proxy auth.
3. Do not commit `.env` and rotate provider secrets if exposed.
4. Enable regular database backups before running campaigns.

### API core

- `API_PORT`, `API_HOST`, `CORS_ORIGIN`
- `PORT` (injected by Railway; API falls back to this value when present)
- `DATABASE_URL`
- `DATABASE_POOL_MAX` (default `5`; total database connections scale with API replicas)
- `ADMIN_ENABLED`, `ADMIN_BASE_URL`, `ADMIN_ROOT_PATH`, `ADMIN_ALLOWED_ROLES`
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_BASE_PATH`, `BETTER_AUTH_TRUSTED_ORIGINS`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- `PII_ENCRYPTION_KEYS_JSON`, `PII_ACTIVE_KEY_VERSION`, `PII_HASH_KEY`

Keep `ADMIN_ENABLED=false` until the admin host, cookie scope, and first backoffice role assignments are configured.

### Authentication providers

- Google:
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - `GOOGLE_WEB_CLIENT_ID`
  - `GOOGLE_IOS_CLIENT_ID`
  - `GOOGLE_ANDROID_CLIENT_ID`
- Apple:
  - `APPLE_CLIENT_ID`
  - `APPLE_CLIENT_SECRET`
  - `APPLE_TEAM_ID`
  - `APPLE_KEY_ID`
  - `APPLE_PRIVATE_KEY`
- Telegram OIDC:
  - `TELEGRAM_CLIENT_ID`
  - `TELEGRAM_CLIENT_SECRET`
  - `TELEGRAM_REDIRECT_URI`
  - `TELEGRAM_SCOPE`
- Twilio Verify:
  - `PHONE_OTP_BACKEND` (`twilio_verify` or `better_auth`)
  - `TWILIO_ACCOUNT_SID`
  - `TWILIO_AUTH_TOKEN`
  - `TWILIO_VERIFY_SERVICE_SID`
  - `TWILIO_VERIFY_DEFAULT_CHANNEL`

### Maps and app

- `EXPO_PUBLIC_API_URL`
- `EXPO_PUBLIC_DEMO_MODE` (`static` for the Cloudflare Pages demo, empty/omitted otherwise)
- `EXPO_PUBLIC_OSM_STYLE_URL`
- `EXPO_PUBLIC_KYC_USER_ID`

### Payments

- dLocal primary gateway:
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

### Argentina-specific flows

- Manual transfer:
  - `MANUAL_TRANSFER_ALIAS`
  - `MANUAL_TRANSFER_CBU`
- WhatsApp links:
  - `WHATSAPP_BASE_URL`
- Email OTP:
  - `EMAIL_OTP_PROVIDER`
  - `EMAIL_OTP_FROM`
  - `RESEND_API_KEY`
  - `RESEND_FROM_EMAIL`
  - `NOTIFICATIONS_CONFIG_PATH` (optional path override for notifications catalog file)
  - `NOTIFICATION_RATE_LIMIT_WINDOW_SECONDS` (anti-spam protection window)
- Didit KYC:
  - `DIDIT_API_KEY`
  - `DIDIT_WORKFLOW_ID`
  - `DIDIT_WORKFLOW_IDENTITY` (optional override for identity-only onboarding)
  - `DIDIT_WORKFLOW_DRIVER_LICENSE` (optional override for Argentine driver-license onboarding)
  - `DIDIT_WORKFLOW_DRIVER_BACKGROUND_CHECK` (optional override for driver background checks)
  - `DIDIT_WEBHOOK_SECRET`
  - `DIDIT_API_BASE_URL`
  - `DIDIT_CALLBACK_URL`
- API Ninjas car catalog:
  - `API_NINJAS_API_KEY`
  - `API_NINJAS_BASE_URL`

### Redis / token persistence

- `REDIS_URL`
- `REDIS_TOKEN` (required for Upstash REST mode; leave empty for standard Redis mode)

### Secure chat (encryption, retention, attachments)

- `CHAT_MASTER_KEYS_JSON`
- `CHAT_ACTIVE_KEY_VERSION`
- `CHAT_RETENTION_DAYS`
- `CHAT_STORAGE_BUCKET`
- `CHAT_STORAGE_PUBLIC_BASE_URL`
- `CHAT_STORAGE_SIGNED_URL_TTL_SECONDS`

### User PII encryption

- `PII_ENCRYPTION_KEYS_JSON`
- `PII_ACTIVE_KEY_VERSION`
- `PII_HASH_KEY`

After applying the PII migration, run `bun run pii:encrypt-users` from `api/` once per environment to encrypt existing DNI and driver license values and populate phone lookup hashes. The script intentionally retains plaintext `phone_number` until the Better Auth phone plugin path is migrated away from that column.

### Analytics, error tracking, and feature flags (PostHog / BossHawk)

Tracking strategy, first-stage metrics, investor metrics, and free-tier guardrails live in
[`docs/posthog-tracking-plan.md`](docs/posthog-tracking-plan.md).

- API:
  - `POSTHOG_KEY`
  - `POSTHOG_HOST`
  - `POSTHOG_ENVIRONMENT` (`development` or `production`)
  - `POSTHOG_DEBUG`
  - `POSTHOG_DISABLED`
  - `POSTHOG_ENABLE_EXCEPTION_AUTOCAPTURE`
  - `POSTHOG_PERSONAL_API_KEY` (required for `flags:*` management commands)
  - `POSTHOG_PROJECT_ID` (required for `flags:*` management commands)
- App (Expo public vars):
  - `EXPO_PUBLIC_POSTHOG_KEY`
  - `EXPO_PUBLIC_POSTHOG_HOST`
  - `EXPO_PUBLIC_POSTHOG_ENVIRONMENT` (`development` or `production`)
  - `EXPO_PUBLIC_POSTHOG_DISABLED`
  - `EXPO_PUBLIC_POSTHOG_DEBUG`
- Marketing web:
  - `VITE_PUBLIC_POSTHOG_TOKEN`
  - `VITE_PUBLIC_POSTHOG_HOST`
  - `VITE_PUBLIC_POSTHOG_ENVIRONMENT` (`development` or `production`)
  - `VITE_PUBLIC_POSTHOG_DISABLED`
  - `VITE_PUBLIC_POSTHOG_DEBUG`

Use the same PostHog project token across API, Expo, and marketing web, then separate dashboards and
insights by the `environment` event property. Local `.env` files should keep these variables set to
`development`; hosted production services should set all three environment variables to `production`.

Feature flag operations:

- List code-defined flags and example commands: `bun run flags:list`
- Check whether code-defined flags are active, partially rolled out, or inactive in PostHog:
  `bun run flags:status`
- Enable a flag for everyone: `bun run flags:enable freeDriverTripPosting`
- Enable a flag for selected user IDs only:
  `bun run flags:add-users freeDriverTripPosting user_123 user_456`
- Disable a flag: `bun run flags:disable freeDriverTripPosting`

### Marketing web

- `VITE_API_URL`
- `VITE_APP_NAME`

## Authentication Architecture (Better Auth)

The API now integrates Better Auth as the core auth system on top of Elysia.

### Core design

- Better Auth is mounted in Elysia and handles canonical auth sessions under `/api/auth/*`.
- Compatibility routes under `/auth/*` are provided for app-facing MVP flows:
  - `GET /auth/google`
  - `GET /auth/apple`
  - `GET /auth/telegram`
  - `GET /auth/telegram/callback`
  - `POST /auth/phone/send-otp`
  - `POST /auth/phone/verify`
- Session model is cookie-first (`credentials: include` on app requests) with persisted client state for routing UX.
- Provider account linking and auth session persistence are stored in database tables compatible with Better Auth core schema (`users`, `account`, `session`, `verification`).

### Provider strategy

- Google OAuth: social sign-in bootstrap and account linking.
- Apple Sign In: iOS-friendly social sign-in path.
- Telegram OIDC: PKCE + state + nonce flow, with optional `phone` scope.
- Twilio Verify: OTP send/check for SMS and WhatsApp channels.

### Recommended user flow

1. User signs in with Google, Apple, Telegram, or email/password.
2. App checks `phoneNumberVerified`.
3. If not verified, app routes to phone OTP screen (`/(auth)/phone-verify`).
4. Twilio Verify confirms possession over SMS/WhatsApp.
5. User can continue to core app routes.
6. Driver-level trust actions still require KYC/manual verification flows.

### Local demo accounts

In development, the API seeds demo email/password accounts when database bootstrapping runs.

Source of truth:

- `packages/shared/src/demo-data.ts` defines the personas, credentials, and verification state in `demoAuthAccounts`.
- `api/src/fixtures/demo-data.ts` re-exports the shared fixture for backend compatibility.
- `api/src/modules/auth/demo-seed.ts` provisions credential accounts and assigns admin roles.
- `api/src/modules/trips/demo-seed.ts` seeds trip/review scenarios for the core passenger and driver personas.

Note: `demoUsers` in `api/src/fixtures/demo-data.ts` uses `@example.com` emails for fixture identity data. The actual sign-in accounts for local testing are the `@demo.car.test` emails below.

| Use case                | Persona          | Email                             | Password              | What it is good for                                                                                  |
| ----------------------- | ---------------- | --------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------- |
| Driver happy path       | Manuel Belgrano  | `driver.verified@demo.car.test`   | `DemoDriver2026!`     | Fully verified driver account for the default booking and profile flows.                             |
| Driver upgrade flow     | Lucía Herrera    | `driver.upgrade@demo.car.test`    | `DemoUpgrade2026!`    | Identity verified, but no Argentine license declared yet. Useful for upgrade and gated driver flows. |
| Superadmin role         | SofíaAdmin       | `admin.super@demo.car.test`       | `DemoSuperAdmin2026!` | Admin-only flows. Seeded with the `superadmin` role.                                                 |
| Moderator role          | Diego Moderador  | `admin.moderator@demo.car.test`   | `DemoModerator2026!`  | Moderation flows. Seeded with the `moderator` role.                                                  |
| Passenger happy path    | Cecilia Greirson | `passenger.cecilia@demo.car.test` | `DemoCecilia2026!`    | Fully verified passenger with the richest trip/demo activity.                                        |
| Onboarding / phone gate | Marcos Díaz      | `passenger.marcos@demo.car.test`  | `DemoMarcos2026!`     | Phone not verified yet. Useful for onboarding and verification gating checks.                        |
| Costa route driver      | Valentina Costa  | `driver.costa@demo.car.test`      | `DemoCosta2026!`      | Fully verified driver persona for Atlantic coast route testing.                                      |
| Metro route driver      | Tomás Pereyra    | `driver.metro@demo.car.test`      | `DemoMetro2026!`      | Fully verified metro-area driver persona for shorter trip and luggage-related UI checks.             |
| Litoral route driver    | Julián Ríos      | `driver.litoral@demo.car.test`    | `DemoLitoral2026!`    | Fully verified driver persona for Rosario and Santa Fe corridor testing.                             |

The deepest seeded trip and review coverage currently lives around the core driver and passenger personas in `api/src/modules/trips/demo-seed.ts`. The admin and regional driver accounts are still available for auth, role, and profile-state testing.

### Auth code structure

- API auth core:
  - `api/src/modules/auth/better-auth.ts`
  - `api/src/modules/auth/plugin.ts`
  - `api/src/modules/auth/routes.ts`
  - `api/src/modules/auth/telegram-oidc.ts`
  - `api/src/modules/auth/twilio-verify.ts`
- App auth integration:
  - `app/src/lib/auth.ts`
  - `app/src/store/session.ts`
  - `app/app/(auth)/sign-in.tsx`
  - `app/app/(auth)/phone-verify.tsx`
- Shared auth contracts:
  - `packages/shared/src/schemas/auth.ts`

## Database and PostGIS Setup

The repository includes `docker-compose.yml` with a PostGIS image.

1. Start Docker services:

```bash
docker compose up -d
```

2. Ensure `.env` has:

```env
DATABASE_URL=postgres://car:car@localhost:5432/car
```

3. Generate and apply migrations:

```bash
bun --cwd api run db:generate
bun --cwd api run db:migrate
```

The API startup also runs:

- `CREATE EXTENSION IF NOT EXISTS postgis`

Before running migration `0025_remove_legacy_rides` against shared or production data, run a
preflight query against `legacy_bookings_trip_migration_failures` in a restored copy of the
database. The migration intentionally aborts if any legacy booking cannot be mapped to a trip.
City names are normalized for punctuation/case, but operators should still reconcile spelling,
accent, or historical pickup/dropoff mismatches before applying it to production.

## How Uber Repo Structure Was Adapted

The original Uber reference is a single Expo codebase. This repository adapts those ideas into monorepo boundaries:

- Route groups in Expo Router (`(auth)`, `(root)`, `(tabs)`)
- Shared utilities moved to `packages/shared`
- Shared components moved to `packages/ui`
- API concerns moved from app-level endpoints to dedicated `api` Elysia service
- Payments abstracted via `packages/integrations` with dLocal as the default payin and payout rail
- Map integration split by platform (`MapPreview.web.tsx` for MapLibre web, native placeholder adapter)

## Learnings Applied

### From Carpoolear

- Country-specific configuration mindset
- Feature-flag style rollout of sensitive modules
- Trust and identity validation as first-class flow
- Hybrid payment realities: digital provider + manual transfers

Carpoolear reputation import is gated by the `externalReputationImport` feature flag and server
cooldown `EXTERNAL_REPUTATION_IMPORT_COOLDOWN_SECONDS`. Trip offer demo overlays are controlled by
`ENABLE_DEMO_TRIP_OFFERS`; set it explicitly in staging so tests can cover persisted-only behavior.

### From the broader carpooling ecosystem

- Trust and safety as architecture concern, not just UI feature
- Clear modular boundaries for growth
- Operational pragmatism and maintainability

## Integrations Package Scope

`packages/integrations` currently includes scaffold adapters for:

- dLocal payins, payouts, webhook signatures, and payment status mapping
- Legacy Mercado Pago webhook signature checks retained for migration cleanup
- Manual transfer instructions (Alias/CBU)
- WhatsApp deep links
- Email OTP generation/send abstraction
- Manual verification queues (DNI/selfie/vehicle/plate)
- Expo push notification helper

## OpenAPI and WebSockets

API includes:

- Swagger UI at `/docs`
- Health endpoint at `/health`
- WebSocket endpoint at `/ws/trips`
- WebSocket endpoint at `/ws/chat/:bookingId`
- Geospatial endpoint at `/trips/nearby` using PostGIS (`ST_DWithin`, `ST_Distance`)

## Didit KYC Setup (Initial Integration)

The current KYC flow first lets users try Mercado Pago OAuth identity validation, then falls
back to Didit document verification when Mercado Pago cannot validate DNI + name. Didit still uses
backend-created sessions plus native SDK launch on mobile, with an in-app browser fallback:

- `POST /verification/mercadopago/start`
- `GET /verification/mercadopago/callback`
- `GET /verification/mercadopago/status/:attemptId`
- `POST /verification/kyc/sessions`
- `GET /verification/kyc/status/:userId`
- `GET /verification/kyc/callback`
- `POST /verification/kyc/webhooks/didit`
- `POST /verification/kyc-waitlist`

Runtime behavior by platform:

- iOS / Android: `@didit-protocol/sdk-react-native` with session token
- Passenger and driver flows require identity verification. Driver license, vehicle/patente, and
  antecedentes penales are optional trust/profile upgrades and do not block publishing.
- Mercado Pago is only offered for identity verification. Driver license verification uses the
  driver-license Didit workflow because Mercado Pago OAuth does not validate licenses.
- iOS / Android fallback: opens Didit `verificationUrl` in an in-app browser wrapper
- Web: opens Didit `verificationUrl` through the Expo web browser bridge
- When the monthly Didit free quota is exhausted (`DIDIT_MONTHLY_FREE_QUOTA`, default `100`), users
  who choose document verification join the authenticated KYC waitlist, separate from the marketing
  landing waitlist.

### 0. Mercado Pago OAuth sandbox

Mercado Pago OAuth is configured server-side only. Local and staging should use sandbox:

- `MERCADO_PAGO_OAUTH_ENV=sandbox`
- `MERCADO_PAGO_OAUTH_CLIENT_ID`
- `MERCADO_PAGO_OAUTH_CLIENT_SECRET`
- `MERCADO_PAGO_OAUTH_REDIRECT_URL`

In sandbox, the token exchange includes `test_token: 'true'`; in production it sends
`test_token: 'false'`. Keep the authorization URL, PKCE verifier/challenge, `state`, and exact static
redirect URL tied to the same server-side attempt. Use Mercado Pago test users to exercise the OAuth
mechanics before production. The callback endpoint returns a small browser page and updates the
server-side attempt; after the browser closes, the app polls
`/verification/mercadopago/status/:attemptId` with a bounded timeout. Attempts expire after 10
minutes and callback/start endpoints are rate-limited.

The validation is best-effort: the API only approves Mercado Pago identity when the provider returns
enough account data to match the submitted DNI hash and the user's account name with fuzzy matching.
DNI comparison accepts DNI and CUIL/CUIT formats, but stores only hashes and redacted audit metadata.
If provider data is missing or mismatched, the app shows the Didit fallback.

### 1. Configure Didit Console

1. Create a KYC workflow in Didit Business Console.
2. Copy API key, workflow id, and webhook secret.
3. Configure webhook destination as:

- `https://<your-api-host>/verification/kyc/webhooks/didit`

### 2. Configure environment

Add all Didit variables to `.env` and restart `api`.

### 2.1 Install app SDK dependency

```bash
bun install
```

This installs `@didit-protocol/sdk-react-native` for the Expo app.

Note: Didit SDK does not run in Expo Go. Use development builds for native verification testing.

### 3. Prepare a test user for app bootstrap

The profile tab starter currently requires an existing API user UUID:

1. Insert or reuse a row in `users` table.
2. Set `EXPO_PUBLIC_KYC_USER_ID` to that UUID.

### 4. Start verification from app

Open Profile tab and use:

- `Start Didit verification`
- `Refresh Didit status`

Native testing commands:

```bash
bun --cwd app run ios
bun --cwd app run android
```

### 5. Webhook signature policy

- Primary verification: `X-Signature-V2`
- Fallback: `X-Signature-Simple`
- Stale timestamp rejection (> 5 minutes)

### 6. Didit White Label and Design Tokens

Didit capture-screen colors and visual branding are configured in Didit Console White Label settings, not in the SDK API.

Suggested token mapping from `DESIGN.md`:

- Primary/action: `#6F58B5`
- Active/pressed: `#574694`
- Light accent background: `#FAF7FE`
- App neutral background: `#FBF8F2`
- Success: `#3DA970`
- Error: `#C75370`

## Testing Architecture

- API unit tests: `api/tests/unit`
- API PostGIS integration tests: `api/tests/integration`
- App unit tests: `app/tests`
- App web E2E tests (Playwright): `app/e2e/specs`
- App native E2E flows (Maestro): `app/maestro/flows`
- Dedicated dockerized test infra: `docker-compose.test.yml`

## Copilot / Cursor Rules

Repository AI instructions are under:

- `.github/instructions/copilot.instructions.md`
- `.github/instructions/cursor.instructions.md`
- `.github/prompts/bootstrap.prompt.md`
- `.github/prompts/feature-ar-integrations.prompt.md`

These rules are tailored to this stack and domain constraints.

## Notes on Current Scope

This is an initial architecture scaffold.

Included:

- Monorepo wiring and strict TS setup
- End-to-end bootstrappable apps
- Baseline auth/token and payment adapter contracts
- PostGIS-ready schema and migration seed

Not included yet:

- Full production trip matching/pricing engine
- Complete KYC operator dashboards
- Full idempotent webhook reconciliation lifecycle
- Full feature-complete E2E and unit test suites

## License and Upstream References

Check each upstream repository for its license terms before reusing implementation details or assets directly.
