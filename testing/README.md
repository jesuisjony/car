# Testing Strategy

This repository uses a production-minded testing pyramid:

- Unit tests:
  - `api/tests/unit` for route-level and auth logic checks.
  - `app/tests` for client-side helper and session behavior.
- Integration tests:
  - `api/tests/integration` runs against real Postgres + PostGIS.
- End-to-end tests:
  - Playwright for user app web journeys (`app/e2e`).
  - Maestro for native journeys (`app/maestro/flows`).

## Commands

From repository root:

- `bun run test:unit`
- `bun run test:api`
- `bun run test:app`
- `bun run test:api:integration`
- `bun run test:api:integration:local`
- `bun run test:api:integration:stack`
- `bun run test:prod-like`
- `bun run test:prod-like:stack`
- `bun run test:e2e:web`
- `bun run test:e2e:web:ui`
- `bun run test:e2e:web:sandbox`
- `bun run test:e2e:reset-db`
- `bun run test:e2e:native`
- `bun run test:e2e:native:ios`
- `bun run test:e2e:native:android`
- `bun run test:e2e:native:sandbox`
- `bun run test:qa`

## Stack readiness checks

From repository root:

- `bun run stack:check` validates local dev infra (Postgres from `DATABASE_URL`, Redis from `REDIS_URL`).
- `bun run stack:check:test` validates integration infra (Postgres from `TEST_DATABASE_URL` and Redis from `REDIS_URL`).
- `bun run stack:check:full` validates infra plus app, api, and web ports.

From app workspace:

- `bun --cwd app run test:e2e:web:install` (one-time browser install)
- `bun --cwd app run test:e2e:web`
- `bun --cwd app run test:e2e:native`

## Production-Like Integration Environment

1. Ensure local Postgres and Redis are running, then copy env defaults if needed:

```bash
cp .env.example .env
```

2. Export test env values:

```bash
export TEST_DATABASE_URL=postgres://car:car@localhost:5432/car_test
export DATABASE_URL=$TEST_DATABASE_URL
export REDIS_URL=redis://127.0.0.1:6379/1
unset REDIS_TOKEN
```

3. Verify integration readiness and run integration tests:

```bash
bun run stack:check:test
bun run test:api:integration
```

Alternative one-command runs:

```bash
bun run test:api:integration:local
bun run test:api:integration:stack
```

- `test:api:integration:local` expects local Postgres and Redis already running.
- `test:api:integration:stack` runs the same local-host flow through the helper script.

## Bootstrap local development environment

1. Copy and adjust environment values:

```bash
cp .env.example .env
```

2. Start core infra and run migrations:

```bash
bun run dev:bootstrap
```

3. Verify infra readiness:

```bash
bun run stack:check
```

4. Start all applications:

```bash
bun run dev
```

## Web E2E (Playwright)

Playwright uses the Expo web user app against the local real API, local Postgres/PostGIS,
Redis, migrations, and seeded demo accounts. Third-party provider checks live in the
opt-in sandbox suite.

1. Install browsers once:

```bash
bun --cwd app run test:e2e:web:install
```

2. Run web E2E:

```bash
bun run test:e2e:web
```

3. Optional deterministic database reset before a local E2E run:

```bash
QA_RESET_DB=1 bun run test:e2e:web
```

You can also run only the reset:

```bash
bun run test:e2e:reset-db
```

The reset script refuses non-local/non-test database URLs and rebuilds the schema with
PostGIS, migrations, and demo auth/trip seed data.

4. Optional interactive mode:

```bash
bun run test:e2e:web:ui
```

5. Optional sandbox provider boundary checks:

```bash
QA_SANDBOX_PROVIDERS=1 bun run test:e2e:web:sandbox
```

## CI QA automation

The manual `qa-automation` GitHub Actions workflow runs the default production-like
web QA path with PostGIS and Redis service containers:

- lint
- typecheck
- app unit tests
- API integration tests
- Playwright web E2E with `QA_RESET_DB=1`
- Playwright report and failure artifacts upload

When dispatching the workflow, enable `include_sandbox` to run the credential-gated
provider boundary suite. Configure these repository secrets for the relevant checks:

- `DIDIT_API_KEY`
- `MERCADO_PAGO_OAUTH_CLIENT_ID`
- `TWILIO_ACCOUNT_SID`
- `TWILIO_AUTH_TOKEN`
- `TWILIO_VERIFY_SERVICE_SID`

Native Maestro flows remain explicit because they need simulator/emulator capacity and
app build selection per runner.

## Native E2E (Maestro)

1. Install Maestro CLI:

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

2. Export app id (for Expo Go this is usually `host.exp.Exponent`):

```bash
export MAESTRO_APP_ID=host.exp.Exponent
export MAESTRO_DEEP_LINK_BASE=car://
```

3. Start simulator/emulator and run flows:

```bash
bun run test:e2e:native
bun run test:e2e:native:ios
bun run test:e2e:native:android
```

See `app/maestro/README.md` for flow-level details.

## Notes

- Integration tests intentionally run against real geospatial SQL behavior (PostGIS) to reduce dev/prod drift.
- Unit tests avoid real network listeners by building the Elysia app in-memory.
- E2E tests rely on stable `testID` selectors in app screens and tabs.
- Add test data fixtures per feature module as the domain grows.
