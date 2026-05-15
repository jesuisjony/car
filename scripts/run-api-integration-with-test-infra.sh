#!/usr/bin/env bash
set -euo pipefail

export TEST_DATABASE_URL="${TEST_DATABASE_URL:-postgres://car:car@localhost:5432/car_test}"
export DATABASE_URL="${DATABASE_URL:-$TEST_DATABASE_URL}"
export REDIS_URL="${REDIS_URL:-redis://127.0.0.1:6379/1}"
unset REDIS_TOKEN

bun run stack:check:test

bun run test:api:integration
