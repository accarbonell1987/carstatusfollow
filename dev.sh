#!/usr/bin/env bash
set -euo pipefail

COMPOSE_FILE="$(dirname "$0")/docker-compose.yml"
COMPOSE_ARGS=(-f "$COMPOSE_FILE")

cmd="${1:-up}"
shift 2>/dev/null || true

case "$cmd" in
  up)
    echo "🔧 Starting development infrastructure..."
    docker compose "${COMPOSE_ARGS[@]}" up -d "$@"
    echo ""
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "  PostgreSQL: localhost:5432"
    echo "  Adminer:    http://localhost:8081"
    echo "  MailDev:    http://localhost:1080"
    echo ""
    echo "  Apps run on the host: pnpm dev"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    ;;
  down)
    docker compose "${COMPOSE_ARGS[@]}" down "$@"
    ;;
  down-v|reset)
    echo "🗑  Stopping and removing volumes (DB data will be lost)..."
    docker compose "${COMPOSE_ARGS[@]}" down -v "$@"
    ;;
  logs)
    docker compose "${COMPOSE_ARGS[@]}" logs -f "$@"
    ;;
  ps|status)
    docker compose "${COMPOSE_ARGS[@]}" ps "$@"
    ;;
  *)
    echo "Usage: dev.sh <command>"
    echo ""
    echo "Commands:"
    echo "  up       Start infrastructure (default)"
    echo "  down     Stop infrastructure"
    echo "  reset    Stop and wipe DB volumes"
    echo "  logs     Tail all logs"
    echo "  ps       Show service status"
    exit 1
    ;;
esac
