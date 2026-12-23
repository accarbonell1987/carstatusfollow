#!/usr/bin/env bash
# Checks the whole repository from a clean clone: dependencies, Prisma clients, types, lint and
# tests. Needs no .env, database or free port, so several copies can run at once.
set -euo pipefail
cd "$(dirname "$0")/.."

# `prisma generate` only needs these to exist. Nothing listens there, so a test that tried to use
# a database would fail instead of reaching a real one.
export DATABASE_URL=postgresql://verify@127.0.0.1:1/verify
export PAYMENTS_DATABASE_URL=$DATABASE_URL CARSTATUS_DATABASE_URL=$DATABASE_URL

# CI=true keeps pnpm from asking anything when there is no terminal.
CI=true pnpm install --frozen-lockfile
pnpm db:generate
pnpm exec turbo type-check lint
pnpm check:architecture
# One package at a time: Vitest already uses every core, and an overloaded computer makes tests
# time out.
pnpm exec turbo test --concurrency=1
