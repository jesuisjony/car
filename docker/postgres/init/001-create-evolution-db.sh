#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${EVOLUTION_POSTGRES_USER:-}" || -z "${EVOLUTION_POSTGRES_PASSWORD:-}" || -z "${EVOLUTION_POSTGRES_DB:-}" ]]; then
  echo "[init] Evolution DB vars are not set; skipping evolution database bootstrap"
  exit 0
fi

role_exists="$({ psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -tAc "SELECT 1 FROM pg_roles WHERE rolname = '${EVOLUTION_POSTGRES_USER}'"; } | tr -d '[:space:]')"

if [[ "$role_exists" != "1" ]]; then
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "CREATE ROLE ${EVOLUTION_POSTGRES_USER} LOGIN PASSWORD '${EVOLUTION_POSTGRES_PASSWORD}'"
fi

database_exists="$({ psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -tAc "SELECT 1 FROM pg_database WHERE datname = '${EVOLUTION_POSTGRES_DB}'"; } | tr -d '[:space:]')"

if [[ "$database_exists" != "1" ]]; then
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "CREATE DATABASE ${EVOLUTION_POSTGRES_DB} OWNER ${EVOLUTION_POSTGRES_USER}"
fi

echo "[init] Evolution database bootstrap completed"
