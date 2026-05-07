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
- `bun run test:prod-like`
- `bun run test:e2e:web`
- `bun run test:e2e:web:ui`
- `bun run test:e2e:native`

From app workspace:

- `bun --cwd app run test:e2e:web:install` (one-time browser install)
- `bun --cwd app run test:e2e:web`
- `bun --cwd app run test:e2e:native`

## Production-Like Integration Environment

1. Start test infrastructure:

```bash
docker compose -f docker-compose.test.yml up -d
```

2. Export test env values:

```bash
export TEST_DATABASE_URL=postgres://car:car@localhost:5433/car_test
export DATABASE_URL=$TEST_DATABASE_URL
export REDIS_URL=http://127.0.0.1:6380
export REDIS_TOKEN=test-token
```

3. Run integration tests:

```bash
bun run test:api:integration
```

4. Stop infra when done:

```bash
docker compose -f docker-compose.test.yml down
```

## Web E2E (Playwright)

Playwright uses the Expo web user app and mocks nearby-rides API responses to keep runs deterministic.

1. Install browsers once:

```bash
bun --cwd app run test:e2e:web:install
```

2. Run web E2E:

```bash
bun run test:e2e:web
```

3. Optional interactive mode:

```bash
bun run test:e2e:web:ui
```

## Native E2E (Maestro)

1. Install Maestro CLI:

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
```

2. Export app id (for Expo Go this is usually `host.exp.Exponent`):

```bash
export MAESTRO_APP_ID=host.exp.Exponent
```

3. Start simulator/emulator and run flows:

```bash
bun run test:e2e:native
```

See `app/maestro/README.md` for flow-level details.

## Notes

- Integration tests intentionally run against real geospatial SQL behavior (PostGIS) to reduce dev/prod drift.
- Unit tests avoid real network listeners by building the Elysia app in-memory.
- E2E tests rely on stable `testID` selectors in app screens and tabs.
- Add test data fixtures per feature module as the domain grows.
