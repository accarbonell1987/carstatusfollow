#!/bin/sh
# The only thing GitHub's deploy key can run on the server.
#
# Installed once, by hand, as /opt/carstatus/deploy.sh (root-owned, mode 700), and bound to the
# key in /root/.ssh/authorized_keys:
#
#   restrict,command="/opt/carstatus/deploy.sh" ssh-ed25519 AAAA... carstatus-deploy-github
#
# With that, whatever the key asks for, sshd runs this script and nothing else: no shell, no
# file copies, no port forwarding. The request reaches it as SSH_ORIGINAL_COMMAND and must be
# exactly "deploy <40-hex commit>"; a GitHub token (valid only while that workflow run lasts)
# arrives on stdin. The script fetches that commit's compose files, pulls that commit's images
# and restarts the `carstatus` project. It never touches other containers, nginx or files
# outside its folder.
#
# Changing this file in the repository changes nothing on the server: reinstall it by hand.
set -eu

REPOSITORY=accarbonell1987/carstatusfollow
REGISTRY=ghcr.io/accarbonell1987
DIR=/opt/carstatus
PORT_DEFAULT=8088

fail() {
  echo "deploy: $*" >&2
  exit 1
}

case "${SSH_ORIGINAL_COMMAND:-}" in
  deploy\ *) sha=${SSH_ORIGINAL_COMMAND#deploy } ;;
  *) fail 'only "deploy <commit>" is allowed' ;;
esac
printf '%s' "$sha" | grep -Eq '^[0-9a-f]{40}$' || fail 'the commit must be 40 lowercase hex characters'

IFS= read -r token || true
[ -n "${token:-}" ] || fail 'a GitHub token is expected on stdin'

cd "$DIR"
[ -f .env.production ] || fail "$DIR/.env.production is missing (docker/README.md)"

# One deploy at a time.
exec 9>"$DIR/.deploy.lock"
flock -n 9 || fail 'another deploy is running'

# Registry credentials live in a throwaway folder, never in root's ~/.docker.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export DOCKER_CONFIG="$work/docker"

fetch() {
  curl -fsSL \
    -H "Authorization: Bearer $token" \
    -H 'Accept: application/vnd.github.raw' \
    "https://api.github.com/repos/$REPOSITORY/contents/$1?ref=$sha" \
    -o "$work/$(basename "$1")" || fail "could not fetch $1 at $sha"
}

echo "Deploying $sha"
fetch docker-compose.prod.yml
fetch docker-compose.vps.yml
fetch docker/Caddyfile
mkdir -p docker
mv "$work/docker-compose.prod.yml" "$work/docker-compose.vps.yml" .
mv "$work/Caddyfile" docker/Caddyfile

printf '%s' "$token" | docker login ghcr.io -u deploy --password-stdin >/dev/null

export IMAGE_REGISTRY="$REGISTRY" IMAGE_TAG="$sha"
compose() {
  docker compose -f docker-compose.prod.yml -f docker-compose.vps.yml --env-file .env.production "$@"
}
compose pull api web
compose up -d --remove-orphans

port=$(sed -n 's/^CARSTATUS_PORT=//p' .env.production)
attempt=0
until curl -sf "http://127.0.0.1:${port:-$PORT_DEFAULT}/health" >/dev/null; do
  attempt=$((attempt + 1))
  [ "$attempt" -lt 30 ] || fail 'CarStatus did not answer on /health'
  sleep 5
done
echo "CarStatus $sha is up"
