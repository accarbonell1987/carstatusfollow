#!/usr/bin/env bash
# Rebuilds the local Docker (docker-compose.yml, `app` profile) from origin/develop plus every
# open pull request against it, so the local app shows all the work in progress. Nothing is
# merged on GitHub and this checkout is left as it is: the combination is built from a copy.
#
#   pnpm docker:local                  # develop + open PRs
#   PREVIEW_BASE=main pnpm docker:local
#
# A pull request that conflicts with the others is skipped and named at the end.
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
cd "$repo"
base="${PREVIEW_BASE:-develop}"

git fetch --prune --quiet origin
# gh uses the same GitHub account git already uses for this repository.
token="$(printf 'protocol=https\nhost=github.com\n\n' | git credential fill | sed -n 's/^password=//p')"
branches="$(GH_TOKEN="$token" gh pr list --base "$base" --state open --json headRefName --jq '.[].headRefName')"

commit="$(git rev-parse "origin/$base")"
included=()
skipped=()
for branch in $branches; do
  if ! git rev-parse --quiet --verify "origin/$branch" >/dev/null; then
    skipped+=("$branch (not on origin)")
  elif tree="$(git merge-tree --write-tree "$commit" "origin/$branch" 2>/dev/null)"; then
    commit="$(git commit-tree "$tree" -p "$commit" -p "origin/$branch" -m "Local preview: $branch")"
    included+=("$branch")
  else
    skipped+=("$branch (conflicts)")
  fi
done

copy="${TMPDIR:-/tmp}/carstatus-local-preview"
rm -rf "$copy"
mkdir -p "$copy"
git archive "$commit" | tar -x -C "$copy"

compose=(docker compose -p "$(basename "$repo")" --project-directory "$copy" -f "$copy/docker-compose.yml" --profile app)
[ -f "$repo/.env" ] && compose+=(--env-file "$repo/.env")
APP_VERSION="${APP_VERSION:-local+${commit:0:7}}" "${compose[@]}" up -d --build

echo ""
echo "Local Docker built from origin/$base (version local+${commit:0:7})"
for branch in ${included[@]+"${included[@]}"}; do echo "  + $branch"; done
for branch in ${skipped[@]+"${skipped[@]}"}; do echo "  ! skipped $branch"; done
echo "Web: http://localhost:3021"
