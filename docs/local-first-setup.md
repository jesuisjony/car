# Local-First Setup and Railway Deploy (No Docker)

Use this checklist to run the project locally without Docker and deploy API to Railway using Nixpacks.

## 1) Enter repository

```bash
cd /Users/jhonny/car
```

## 2) Install required tools

```bash
brew install mise postgresql@17 postgis redis
```

## 3) Activate mise and install project toolchain

```bash
eval "$(mise activate zsh)"
mise trust
mise install
bun install
```

## 4) Create env file (only if missing)

```bash
[ -f .env ] || cp .env.example .env
```

Ensure these values are set in `.env` (Postgres 17 on port 5433):

```
DATABASE_URL=postgres://car:car@localhost:5433/car
```

## 5) Start local services (Postgres 17 + Redis)

Postgres 17 runs on port **5433** so it coexists with any other Postgres version on the default 5432.

```bash
export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"
# Configure port 5433 only on first-time setup (idempotent)
grep -q 'port = 5433' /opt/homebrew/var/postgresql@17/postgresql.conf || \
  echo 'port = 5433' >> /opt/homebrew/var/postgresql@17/postgresql.conf
brew services start postgresql@17
brew services start redis
```

## 6) Create local databases and enable PostGIS

```bash
export PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"
createuser -h localhost -p 5433 -s car || true
psql -h localhost -p 5433 postgres -c "ALTER USER car WITH PASSWORD 'car';"
createdb -h localhost -p 5433 -O car car || true
createdb -h localhost -p 5433 -O car car_test || true
psql -h localhost -p 5433 -d car -c "CREATE EXTENSION IF NOT EXISTS postgis;"
psql -h localhost -p 5433 -d car_test -c "CREATE EXTENSION IF NOT EXISTS postgis;"
```

## 7) Verify stack and run migrations

```bash
bun run stack:check
bun run dev:bootstrap
```

## 8) Start all apps

```bash
bun run dev
```

The Expo task runs as a development-build server on port 8083 and is marked interactive in Turbo, so Expo shortcuts such as `i` are forwarded from the Turbo process. If a development build is already installed on the iOS simulator, manually opening it should connect to this running Metro server.

If you want the mobile app installed as a normal development build on a simulator or physical device instead of Expo Go, use one of these commands from the repo root:

```bash
bun run dev:ios
bun run dev:ios:simulator
bun run dev:ios:clean
bun run dev:ios:device
bun run dev:android
bun run dev:android:device
```

Notes:

- The first native run generates local `app/ios` and `app/android` folders via Expo prebuild.
- `dev:ios`, `dev:ios:simulator`, and `dev:ios:clean` follow the davar pattern and use plain Expo iOS commands.
- Apple Sign-In capability can require code signing even on simulator. Keep `IOS_ENABLE_APPLE_SIGN_IN=false` for local simulator development unless you intentionally need Apple Sign-In capability.
- `dev:ios:device` is for a real iPhone; it uses Expo CLI `--device` selection and requires Xcode code signing certificates/team setup.
- `dev:android:device` requires Android Studio tooling and a connected Android device or emulator.

## 9) Run API validation in another terminal

```bash
cd /Users/jhonny/car
bun --cwd api run typecheck
bun --cwd api run test
bun run test:api:integration:local
```

## 10) Commit and push changes

```bash
cd /Users/jhonny/car
git add -A
git commit -m "chore: local-first no-docker setup and railway nixpacks"
git push origin feat/ux-ui
```

## 11) Deploy API to Railway (no Docker)

```bash
command -v railway >/dev/null 2>&1 || npm install -g @railway/cli
railway login
cd /Users/jhonny/car
railway link
railway up
```

## 12) Set Railway variables (replace placeholders)

```bash
railway variables set \
  NODE_ENV=production \
  API_HOST=0.0.0.0 \
  API_PORT=3007 \
  BETTER_AUTH_SECRET=<32+_char_secret> \
  BETTER_AUTH_URL=https://<your-api-domain> \
  JWT_ACCESS_SECRET=<strong_secret> \
  JWT_REFRESH_SECRET=<strong_secret> \
  DATABASE_URL=<railway_postgres_url> \
  CORS_ORIGIN=https://<your-app-domain> \
  DIDIT_API_KEY=<value> \
  DIDIT_WORKFLOW_ID=<value> \
  DIDIT_WEBHOOK_SECRET=<value> \
  EVOLUTION_SEND_ENABLED=false
```

## 13) Verify deployment

```bash
railway logs
curl -fsS https://<your-api-domain>/health
```
