#!/usr/bin/env bash
# Merge upstream (venvk/obsidian-library-plugin) main into a fresh branch off
# origin/main, ready for a pull request. Never pushes anything upstream.
#
#   scripts/sync-upstream.sh          merge and stop for review
#   scripts/sync-upstream.sh --push   also push the branch to origin
#
# On conflict, the version files (manifest.json, package.json,
# package-lock.json, versions.json) take upstream's content and keep this
# fork's id, name and version (scripts/forkFields.mjs), and README.md keeps
# this fork's. .github/upstream-version records the upstream version merged,
# for the release notes. Workflows upstream adds or changes are listed for
# review: they would run in this repository.
set -euo pipefail

UPSTREAM_URL="https://github.com/venvk/obsidian-library-plugin.git"
PUSH="${1:-}"
cd "$(git rev-parse --show-toplevel)"

if [ -n "$(git status --porcelain)" ]; then
	echo "The working tree has changes; commit or stash them first." >&2
	exit 1
fi

git remote get-url upstream >/dev/null 2>&1 || git remote add upstream "$UPSTREAM_URL"
# Upstream's tags would collide with this fork's own version tags.
git config remote.upstream.tagOpt --no-tags
git fetch --no-tags upstream main
git fetch origin main

if [ "$(git rev-list --count origin/main..upstream/main)" = "0" ]; then
	echo "origin/main already contains upstream/main."
	exit 0
fi

version="$(git show upstream/main:manifest.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).version))')"
branch="chore/sync-upstream-${version}"
git checkout -B "$branch" origin/main

if git merge --no-ff --no-commit upstream/main; then
	echo "Merged cleanly."
else
	# Files this fork deleted stay deleted.
	while IFS= read -r path; do
		case "$path" in ''|'#'*) continue ;; esac
		if git ls-files -u -- "$path" | grep -q .; then git rm -q -- "$path"; fi
	done < .github/upstream-ignore
	# Version files: upstream's content, this fork's id, name and version.
	conflicted=()
	for path in manifest.json package.json package-lock.json versions.json; do
		if git ls-files -u -- "$path" | grep -q .; then conflicted+=("$path"); fi
	done
	if [ "${#conflicted[@]}" -gt 0 ]; then node scripts/forkFields.mjs "${conflicted[@]}"; fi
	# The README describes this fork, not upstream.
	if git ls-files -u -- README.md | grep -q .; then
		echo "Conflict in README.md: keeping this fork's README." >&2
		git checkout --ours -- README.md && git add -- README.md
	fi
fi

# The upstream version this merge brings in, part of the merge commit.
echo "$version" > .github/upstream-version
git add .github/upstream-version
if git ls-files -u | grep -q .; then
	echo "Conflicts left to resolve by hand:" >&2
	git diff --name-only --diff-filter=U >&2
	echo "Resolve them, then: git commit -m 'chore(upstream): merge upstream ${version}'" >&2
	exit 2
fi
git commit -q -m "chore(upstream): merge upstream ${version}"

workflows="$(git diff --name-status origin/main HEAD -- .github/workflows)"
if [ -n "$workflows" ]; then
	echo
	echo "Upstream adds or changes these workflows; review them before the pull request." >&2
	echo "A workflow this fork does not want goes in .github/upstream-ignore and is deleted here." >&2
	echo "$workflows" >&2
	echo
fi

npm ci --no-audit --no-fund
npm run lint
npm test
npm run build

if [ "$PUSH" = "--push" ]; then
	git push -u origin "$branch"
fi
echo
echo "Next: open a pull request from $branch titled 'chore(upstream): merge upstream ${version}'"
echo "and merge it with 'Create a merge commit' (not squash)."
