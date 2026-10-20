#!/bin/sh
# Publishes a branch to the VPS from your own computer, for when GitHub Actions is off.
# Does what the "Deploy develop" workflow does: numbers the deploy, builds both images, pushes
# them to GitHub's registry and runs the server's deploy.sh, which pulls them and restarts only
# CarStatus.
#
#   sh docker/deploy-local.sh                        # develop, through the `hostinger` SSH alias
#   sh docker/deploy-local.sh my-vps                 # another SSH host or alias
#   DEPLOY_BRANCH=main sh docker/deploy-local.sh     # another branch (a future production server)
#   ALLOW_ANY_COMMIT=1 sh docker/deploy-local.sh     # emergencies only: a commit that is not the tip
#
# carstatus.guay.pro is the test environment and runs develop; main is kept for a separate
# production environment later. HEAD must be the tip of origin/$DEPLOY_BRANCH
# (git switch develop && git pull) unless ALLOW_ANY_COMMIT=1.
#
# Every deploy gets a version YYYY.MM.DD.N+sha7 (2026.10.15.2+9bb7a9f): the date in Asunción,
# N counting that day's deploys, and the commit. It is pushed as the annotated git tag
# vYYYY.MM.DD.N, baked into both images (/health and the footer show it) and used as an image
# tag next to the commit's.
#
# Needs Docker with buildx, the GitHub CLI signed in with the `write:packages` scope
# (gh auth refresh -s write:packages), permission to push tags to the repository and an SSH
# login on the server that may run /opt/carstatus/deploy.sh. The commit must already be on
# GitHub: the server reads its compose files from there.
set -eu

REPOSITORY=accarbonell1987/carstatusfollow
REGISTRY=ghcr.io/accarbonell1987
REMOTE=origin
RELEASE_BRANCH=${DEPLOY_BRANCH:-develop}
# The shop's clock, so the date in the version is the day the shop saw the deploy.
VERSION_TIMEZONE=America/Asuncion
host=${1:-hostinger}

fail() {
  echo "deploy-local: $*" >&2
  exit 1
}

cd "$(git rev-parse --show-toplevel)"
[ -z "$(git status --porcelain)" ] || fail 'there are uncommitted changes; commit or stash them first'

# Tags too: the day's deploy count is read from them.
git fetch --quiet --tags "$REMOTE" "$RELEASE_BRANCH" || fail "could not fetch $RELEASE_BRANCH and tags from $REMOTE"
sha=$(git rev-parse HEAD)
is_release=1
if [ "$sha" != "$(git rev-parse "$REMOTE/$RELEASE_BRANCH")" ]; then
  [ "${ALLOW_ANY_COMMIT:-}" = 1 ] ||
    fail "HEAD is not the tip of $REMOTE/$RELEASE_BRANCH (git switch $RELEASE_BRANCH && git pull, or DEPLOY_BRANCH=<branch>). In an emergency, ALLOW_ANY_COMMIT=1 deploys this commit anyway."
  echo "deploy-local: ALLOW_ANY_COMMIT=1, deploying $sha, which is not $REMOTE/$RELEASE_BRANCH" >&2
  is_release=0
fi
gh api "repos/$REPOSITORY/commits/$sha" --silent 2>/dev/null || fail "commit $sha is not on GitHub yet; push it first"

token=$(gh auth token) || fail 'the GitHub CLI is not signed in (gh auth login)'
gh auth status 2>&1 | grep -q 'write:packages' || fail 'the GitHub CLI needs the write:packages scope: gh auth refresh -s write:packages'

# N is one past the highest of the day's tags, so a skipped number is never reused.
day=$(TZ=$VERSION_TIMEZONE date +%Y.%m.%d)
last=$(git tag -l "v$day.*" | sed "s/^v$day\.//" | grep -E '^[0-9]+$' | sort -n | tail -n 1)
tag="v$day.$((${last:-0} + 1))"
version="${tag#v}+$(printf '%.7s' "$sha")"

# Pushing the tag first reserves the number: a second deploy racing this one is refused here
# instead of shipping the same version.
git tag -a "$tag" -m "Deploy $version" "$sha"
if ! git push --quiet "$REMOTE" "refs/tags/$tag"; then
  git tag -d "$tag" >/dev/null
  fail "could not push the tag $tag (did someone else just deploy?); run again"
fi

# Until the server is asked to deploy, a failure means this version never ran anywhere, so its
# tag goes away. From then on the tag stays: the server may already be running it.
is_handed_over=0
cleanup() {
  docker logout ghcr.io >/dev/null 2>&1 || true
  if [ "$is_handed_over" = 0 ]; then
    git push --quiet --delete "$REMOTE" "refs/tags/$tag" 2>/dev/null || echo "deploy-local: delete the tag $tag by hand" >&2
    git tag -d "$tag" >/dev/null 2>&1 || true
  fi
}
# Signed in to the registry only while this runs. (A throwaway DOCKER_CONFIG, as on the server,
# would also drop Docker Desktop's context and plugins.)
trap cleanup EXIT
printf '%s' "$token" | docker login ghcr.io -u "$(gh api user -q .login)" --password-stdin >/dev/null

echo "Building $version"
for app in api web; do
  image="$REGISTRY/carstatus-$app"
  # deploy.sh pulls by commit, so the other tags are for people: the version, and the branch
  # name for whatever that environment runs now (an emergency deploy of another commit leaves
  # it alone).
  release_tag=
  [ "$is_release" = 0 ] || release_tag="-t $image:$RELEASE_BRANCH"
  # The server is x86-64; on an Apple Silicon Mac this cross-compiles, which takes longer.
  # shellcheck disable=SC2086 # release_tag is either empty or two words on purpose.
  docker buildx build --platform linux/amd64 \
    -f "apps/$app/Dockerfile" \
    --build-arg "APP_VERSION=$version" \
    --build-arg "NEXT_PUBLIC_POSTHOG_KEY=${POSTHOG_KEY:-}" \
    --build-arg "NEXT_PUBLIC_POSTHOG_HOST=${POSTHOG_HOST:-https://eu.i.posthog.com}" \
    -t "$image:$sha" \
    -t "$image:$tag" \
    $release_tag \
    --push .
done

echo "Deploying $version on $host"
is_handed_over=1
# deploy.sh reads the token from stdin only while it runs, to fetch the compose files and the
# images; it is not stored on the server.
printf '%s\n' "$token" | ssh "$host" "SSH_ORIGINAL_COMMAND='deploy $sha' /opt/carstatus/deploy.sh"
echo "CarStatus $version is deployed (tag $tag)"
