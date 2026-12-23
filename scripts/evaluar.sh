#!/usr/bin/env bash
# Starts CarStatus whole (API, web, a throwaway Postgres and photo storage) from this working
# copy, with sample data and test sessions instead of the IAM, for agents to try changes.
#
#   scripts/evaluar.sh            start it, or show where it runs if it already does
#   scripts/evaluar.sh --detener  remove everything it created: containers, volumes, network, image
#
# Names and ports belong to this copy (a compose project named after its path), so two copies
# and dev.sh run at the same time. Needs Docker and nothing from the IAM; the compose file pins every setting a .env could bring in.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# Same path, same project: --detener finds what an earlier start created.
export COMPOSE_PROJECT_NAME="carstatus-eval-$(printf '%s' "$ROOT" | cksum | cut -d' ' -f1)"
IMAGE="$COMPOSE_PROJECT_NAME-dev:local"
compose() { docker compose -f "$ROOT/docker/evaluar.compose.yml" "$@"; }

set_ports() {
  export EVAL_HUB_PORT=$1 EVAL_WEB_PORT=$(($1 + 1)) EVAL_API_PORT=$(($1 + 2)) \
    EVAL_STORAGE_PORT=$(($1 + 3))
}
# Bash itself, so no netcat is needed: the connection opens only if something listens.
is_port_taken() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

print_access() {
  local hub="http://localhost:$EVAL_HUB_PORT"
  cat <<EOF

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  CarStatus de evaluación ($COMPOSE_PROJECT_NAME)

  Entrar (el hub de prueba enmarca la web con la sesión elegida):
    $hub/?como=owner-a        Dueña de Taller A (con datos de ejemplo)
    $hub/?como=front-desk-a   Asesor de Taller A
    $hub/?como=owner-b        Dueño de Taller B (vacío)
    Otra pantalla: agregar &ruta=/vehicles

  API:  http://localhost:$EVAL_API_PORT   (docs en /docs, salud en /health)
        Con sesión desde curl:
        curl -H "Authorization: Bearer \$(scripts/evaluar.sh --token owner-b)" \\
          http://localhost:$EVAL_API_PORT/api/customers
  Web directa (sin sesión): http://localhost:$EVAL_WEB_PORT

  Sin IAM: Equipo falla y los planes no tienen topes. Los mails van al log de la API:
    COMPOSE_PROJECT_NAME=$COMPOSE_PROJECT_NAME docker compose -f docker/evaluar.compose.yml logs api
  Borrar todo: scripts/evaluar.sh --detener
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EOF
}

case "${1:-}" in
  --detener)
    set_ports 0 # only for interpolation; down does not publish anything
    # rm --volumes takes the containers' anonymous node_modules volumes, as dev.sh does.
    compose rm --stop --force --volumes
    compose down --volumes --remove-orphans
    docker image rm "$IMAGE" >/dev/null 2>&1 || true
    docker image prune -f --filter "label=com.carstatus.eval=$COMPOSE_PROJECT_NAME" >/dev/null
    echo "Removed $COMPOSE_PROJECT_NAME."
    exit 0
    ;;
  --token)
    # The same token the stand-in hub sends (apps/api/src/lib/test-sessions.ts).
    encode() { printf '%s' "$1" | base64 | tr '+/' '-_' | tr -d '=\n'; }
    payload=$(printf '{"sub":"%s","exp":4102444800}' "${2:-owner-a}")
    echo "$(encode '{"alg":"none"}').$(encode "$payload").test-session"
    exit 0
    ;;
  '') ;;
  *)
    echo "Usage: scripts/evaluar.sh [--detener | --token <person>]" >&2
    exit 1
    ;;
esac

# Already running (even half, after a failed start): keep its ports and bring it up again.
if running=$(set_ports 0 && compose port hub 80 2>/dev/null) && [ -n "$running" ]; then
  set_ports "${running##*:}"
else
  # A block of four free ports, starting where this copy's name points so copies rarely meet.
  base=$((20000 + $(printf '%s' "$ROOT" | cksum | cut -d' ' -f1) % 1000 * 10))
  found=
  for _ in $(seq 1 100); do
    set_ports "$base"
    if ! is_port_taken "$EVAL_HUB_PORT" && ! is_port_taken "$EVAL_WEB_PORT" &&
      ! is_port_taken "$EVAL_API_PORT" && ! is_port_taken "$EVAL_STORAGE_PORT"; then
      found=1
      break
    fi
    base=$((base + 10 > 29990 ? 20000 : base + 10))
  done
  [ -n "$found" ] || { echo "No four free ports in a row between 20000 and 29999." >&2; exit 1; }
fi

echo "Starting $COMPOSE_PROJECT_NAME (the first build takes a few minutes)..."
# Recreating api and web would orphan their anonymous node_modules volumes (and keep stale ones
# after a dependency change): remove them with their containers first.
compose rm --stop --force --volumes api web
compose up -d --build
# --build re-tags the image when the code changed and leaves the previous one dangling.
docker image prune -f --filter "label=com.carstatus.eval=$COMPOSE_PROJECT_NAME" >/dev/null

wait_for() {
  local name=$1 url=$2
  for _ in $(seq 1 180); do
    if curl -fs -o /dev/null "$url"; then return 0; fi
    sleep 2
  done
  echo "$name did not answer at $url. Logs: COMPOSE_PROJECT_NAME=$COMPOSE_PROJECT_NAME docker compose -f docker/evaluar.compose.yml logs $name" >&2
  exit 1
}
wait_for api "http://localhost:$EVAL_API_PORT/health"
wait_for web "http://localhost:$EVAL_WEB_PORT/"
print_access
