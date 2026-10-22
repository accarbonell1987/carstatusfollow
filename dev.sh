#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
COMPOSE=(docker compose -f "$ROOT/docker-compose.yml")

# `down` alone leaves each container's anonymous node_modules volumes behind
# (one copy of the dependencies per `up`). `rm --volumes` removes those with
# their containers; named volumes (database, photos) are never touched.
# Profile '*' so the app services go down too, whichever profile started them.
stop_and_remove() {
  "${COMPOSE[@]}" --profile '*' rm --stop --force --volumes
  "${COMPOSE[@]}" --profile '*' down --remove-orphans "$@"
}

cmd="${1:-up}"
shift 2>/dev/null || true

case "$cmd" in
  up)
    echo "🔧 Starting CarStatus (infrastructure + API and web in dev mode)..."
    "${COMPOSE[@]}" --profile dev up -d --build "$@"
    # --build re-tags carstatus-dev:local and leaves the previous build dangling.
    docker image prune -f --filter label=com.carstatus.dev=true >/dev/null
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "  Web:     http://localhost:3021 (from the hub: http://localhost:3001)"
    echo "  API:     http://localhost:3011"
    echo "  MailDev: http://localhost:1081"
    echo "  Adminer: http://localhost:8082"
    echo ""
    echo "  Needs core-platform's IAM: run its ./dev.sh first."
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    ;;
  infra)
    echo "🔧 Starting development infrastructure only..."
    "${COMPOSE[@]}" up -d "$@"
    echo ""
    echo "  Apps run on the host: pnpm dev"
    ;;
  down)
    stop_and_remove "$@"
    ;;
  down-v|reset)
    echo "🗑  Stopping and removing volumes (DB data will be lost)..."
    "${COMPOSE[@]}" --profile '*' down -v "$@"
    ;;
  logs)
    "${COMPOSE[@]}" --profile '*' logs -f "$@"
    ;;
  ps|status)
    "${COMPOSE[@]}" --profile '*' ps "$@"
    ;;
  *)
    echo "Usage: dev.sh <command>"
    echo ""
    echo "Commands:"
    echo "  up       Infrastructure + API and web in Docker, hot reload (default)"
    echo "  infra    Infrastructure only, for pnpm dev on the host"
    echo "  down     Stop everything (keeps the data)"
    echo "  reset    Stop and wipe DB volumes"
    echo "  logs     Tail all logs"
    echo "  ps       Show service status"
    exit 1
    ;;
esac
