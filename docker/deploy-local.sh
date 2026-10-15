#!/bin/sh
# Publishes a commit to the VPS from your own computer, for when GitHub Actions is off.
# Does what the "Deploy develop" workflow does: builds both images, pushes them to GitHub's
# registry and runs the server's deploy.sh, which pulls them and restarts only CarStatus.
#
#   sh docker/deploy-local.sh            # the commit you are on, through the `hostinger` SSH alias
#   sh docker/deploy-local.sh my-vps     # another SSH host or alias
#
# Needs Docker with buildx, the GitHub CLI signed in with the `write:packages` scope
# (gh auth refresh -s write:packages) and an SSH login on the server that may run
# /opt/carstatus/deploy.sh. The commit must already be on GitHub: the server reads its compose
# files from there.
set -eu

REPOSITORY=accarbonell1987/carstatusfollow
REGISTRY=ghcr.io/accarbonell1987
host=${1:-hostinger}

fail() {
  echo "deploy-local: $*" >&2
  exit 1
}

cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || fail 'there are uncommitted changes; commit or stash them first'
sha=$(git rev-parse HEAD)
gh api "repos/$REPOSITORY/commits/$sha" --silent 2>/dev/null || fail "commit $sha is not on GitHub yet; push it first"

token=$(gh auth token) || fail 'the GitHub CLI is not signed in (gh auth login)'
gh auth status 2>&1 | grep -q 'write:packages' || fail 'the GitHub CLI needs the write:packages scope: gh auth refresh -s write:packages'

# Signed in to the registry only while this runs. (A throwaway DOCKER_CONFIG, as on the server,
# would also drop Docker Desktop's context and plugins.)
trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT
printf '%s' "$token" | docker login ghcr.io -u "$(gh api user -q .login)" --password-stdin >/dev/null

echo "Building $sha"
for app in api web; do
  # The server is x86-64; on an Apple Silicon Mac this cross-compiles, which takes longer.
  docker buildx build --platform linux/amd64 \
    -f "apps/$app/Dockerfile" \
    -t "$REGISTRY/carstatus-$app:$sha" \
    -t "$REGISTRY/carstatus-$app:develop" \
    --push .
done

echo "Deploying $sha on $host"
# deploy.sh reads the token from stdin only while it runs, to fetch the compose files and the
# images; it is not stored on the server.
printf '%s\n' "$token" | ssh "$host" "SSH_ORIGINAL_COMMAND='deploy $sha' /opt/carstatus/deploy.sh"
