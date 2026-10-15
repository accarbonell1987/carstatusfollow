#!/bin/sh
# Read-only look at a server before installing CarStatus next to other systems.
# Changes nothing: it only reports. Run it on the server and share the output.
#
#   sh vps-check.sh

port="${CARSTATUS_PORT:-8088}"

section() { printf '\n== %s ==\n' "$1"; }

section 'System'
uname -srm
[ -r /etc/os-release ] && . /etc/os-release && echo "$PRETTY_NAME"

section 'Memory and disk'
free -h 2>/dev/null || echo 'free: not available'
df -h / 2>/dev/null

section 'Docker'
if command -v docker >/dev/null 2>&1; then
  docker --version
  docker compose version 2>/dev/null || echo 'docker compose: NOT available (CarStatus needs 2.24.4 or newer)'
  echo
  echo 'Running containers:'
  docker ps --format '  {{.Names}}  {{.Image}}  {{.Ports}}' 2>/dev/null || echo '  (no permission to list; run with sudo)'
  echo
  echo 'Existing CarStatus volumes (should be none on a first install):'
  docker volume ls --format '  {{.Name}}' 2>/dev/null | grep '^  carstatus_' || echo '  none'
else
  echo 'Docker: NOT installed'
fi

section 'Who listens on ports 80, 443 and the CarStatus port'
if command -v ss >/dev/null 2>&1; then
  ss -ltnp 2>/dev/null | awk -v p=":$port\$" 'NR == 1 || $4 ~ /:80$/ || $4 ~ /:443$/ || $4 ~ p'
else
  echo 'ss: not available'
fi
echo "CarStatus would use 127.0.0.1:$port (change it with CARSTATUS_PORT if it is taken)."

section 'Web proxy'
for proxy in nginx caddy traefik apache2 httpd; do
  if command -v "$proxy" >/dev/null 2>&1 || pgrep -x "$proxy" >/dev/null 2>&1; then
    echo "found: $proxy"
  fi
done
docker ps --format '{{.Image}}' 2>/dev/null | grep -Ei 'nginx|traefik|caddy|proxy' | sed 's/^/found in Docker: /'
[ -d /etc/nginx/sites-enabled ] && echo 'nginx sites:' && ls /etc/nginx/sites-enabled | sed 's/^/  /'

echo
echo 'Done. Nothing was changed.'
