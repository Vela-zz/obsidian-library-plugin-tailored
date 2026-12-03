# Developing this fork

This repository is a customized fork of [venvk/obsidian-library-plugin](https://github.com/venvk/obsidian-library-plugin).
Upstream fixes and features are merged **into** this fork; nothing is ever pushed back.

## Setup

```sh
npm ci
npm test          # vitest, once
npm run test:watch
npm run lint
npm run build     # type-check + production bundle (main.js)
npm run dev       # watch build
```

Tests live in `tests/` and run under vitest with jsdom. The `obsidian` package ships types only, so
`tests/stubs/obsidian.ts` provides a small runtime stand-in (`requestUrl` is a `vi.fn` to mock per test).
Recorded API responses used as fixtures go in `tests/fixtures/`.

## Workflow

1. **Branch** from `main` with a Conventional branch name:
   `feat/<topic>`, `fix/<topic>`, `perf/<topic>`, `refactor/<topic>`, `test/<topic>`, `docs/<topic>`,
   `ci/<topic>`, `chore/<topic>`. Several features can be developed in parallel on their own branches;
   a feature that needs another one's code branches from it and its pull request targets it until it merges.
   Before merging the base of such a stack, retarget the pull requests on top of it to `main`:
   deleting a merged branch closes the pull requests that still target it.
2. **TDD**: write the failing test first, then the code that makes it pass, then refactor.
3. **Commit** with [Conventional Commits](https://www.conventionalcommits.org/):
   `type(scope): summary` in English, imperative mood. A breaking change uses `!` or a `BREAKING CHANGE:` footer.
4. **Pull request** into `main`, merged once the `check` job (lint, test, build) passes. Feature pull requests
   are **squash-merged**, so give them a Conventional Commit title: it becomes the commit on `main` and the
   line in the release notes.

## Build-time features

`features.json` switches optional parts of the plugin on or off for every build (`npm run build`,
`npm run dev`, the release) and for the tests:

```json
{
	"nft": false
}
```

- `nft`: NFTs (wallet imports, the NFT settings tab, its API keys and commands). Off in this fork.

A switch that is off:

1. becomes the constant `__FEATURE_<NAME>__ = false` (esbuild and vitest `define`, declared in
   `src/features.d.ts`), which `src/forkFeatures.ts` exposes as a flag (`NFT_ENABLED`). Upstream files check
   that flag at one-line `// fork:` hooks to hide the feature and return before running it;
2. swaps the feature's module for a stub (`src/nftOff.ts` for `src/nft.ts`) that passes its pure helpers through
   and replaces its network functions, so the bundler leaves that code out of `main.js`.

The feature's source stays untouched, so upstream changes to it still merge cleanly. To bring one back, set it to
`true` and build. `scripts/features.mjs` checks the file (an unknown or missing name, or a value other than
`true`/`false`, stops the build), and `tests/features.test.ts` builds the bundle both ways to check which
functions are in it. When an upstream sync adds a network function to `nft.ts` that other files call, add it to
the stub and to that test.

## CI/CD

| Workflow | Runs on | Does |
| --- | --- | --- |
| `ci.yml` | pull requests, pushes to `main` | lint, test, build (`check` job), read-only token |
| `publish.yml` | a version tag such as `2.8.0` | checks the tag against `manifest.json` and `package.json`, lints, tests, builds, then publishes the GitHub release with `main.js`, `manifest.json`, `styles.css` |
| `upstream-watch.yml` | weekly | keeps one `upstream` issue listing upstream commits not merged yet |
| `dependabot.yml` | monthly | one grouped pull request for GitHub Actions updates; npm security fixes |

No workflow uses `pull_request_target`, which runs with a write token in this repository
([why that matters](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target)).
Keep it that way: pull request checks run on `pull_request`.

## Versioning and releases

[Semantic Versioning](https://semver.org/), tagged by hand from `main`:

```sh
git switch main && git pull
npm version minor        # or patch / major: bumps package.json, manifest.json, versions.json, commits and tags
git push --follow-tags   # the tag starts publish.yml
```

- Tags have no `v` prefix (`.npmrc`): Obsidian needs the tag to equal `manifest.json`'s version.
- Pick the bump from what was merged since the last tag: a `feat` → minor, only `fix`/`perf` → patch,
  a breaking change → major.
- The release notes start with the upstream version the build is based on (`.github/upstream-version`, written
  by `scripts/sync-upstream.sh`), then list the pull requests merged since the previous tag.

**Tag strategy.** This fork has its own version line, continued from upstream 2.7.5, and its own tags:

- **Plugin id.** It is `library-tailored`, not upstream's `library`. Obsidian checks community plugins for updates
  by id, so with upstream's id it would offer upstream's next release as an update and replace the fork.
- **Tags.** Upstream's tags never enter this repository (`sync-upstream.sh` fetches with `--no-tags`), so the
  fork's `2.8.0` and upstream's `2.8.0` never collide. They are different builds; the release notes say which
  upstream version a fork release contains.
- **Version files during syncs.** An upstream sync never moves the fork's version. On conflict,
  `scripts/forkFields.mjs` takes upstream's `manifest.json`, `package.json`, `package-lock.json` and
  `versions.json` (dependencies, `minAppVersion`, description) and keeps the fork's id, name and version.
- **Bumps.** Release after a sync like after any change. An upstream sync is a `chore` but brings upstream's
  features and fixes, so pick the bump from what upstream changed too.

Install a release with [BRAT](https://github.com/TfTHacker/obsidian42-brat) (`Vela-zz/obsidian-library-plugin-tailored`)
or by copying the three release files into `.obsidian/plugins/library-tailored/`.

## Merging upstream

The *Upstream watch* workflow checks upstream weekly and keeps one issue labelled `upstream` listing the
commits not merged yet. To merge them:

```sh
scripts/sync-upstream.sh --push
```

It merges `upstream/main` into `chore/sync-upstream-<version>` off `origin/main`, keeps files this fork
deleted (`.github/upstream-ignore`) deleted, takes upstream's version files with this fork's id, name and version,
keeps this fork's README, records the upstream version in `.github/upstream-version`, lists any workflow
upstream adds or changes, and runs lint, tests and build. Review listed workflows before merging: they would
run here. Open a pull request titled `chore(upstream): merge upstream <version>` and merge it with
**Create a merge commit**, never squash: the merge commit is what lets the next sync start where this one ended.

## Repository settings

- Actions enabled (*Actions* tab → enable workflows).
- *Settings → General*: squash and merge-commit merges allowed; "Automatically delete head branches" on.
- *Settings → Actions → General → Workflow permissions*: read repository contents (the default). Workflows
  ask for more per job.

## Private repository

Nothing here depends on being a GitHub fork: upstream is fetched by URL. The repository can leave the fork
network (*Settings → General → Danger Zone → Leave fork network*) and then be made private. Then:

- The release skips build attestations (they need a public repository or Enterprise Cloud).
- Actions minutes count against the private-repository allowance (a CI run takes a couple of minutes).
- BRAT installs from a private repository only with a GitHub token.

## Keeping upstream merges easy

- Put fork code in its own files (`src/searchSources.ts`, `src/providerSetup.ts`, `src/i18nFork.ts`, …) and
  keep edits to upstream files to small, commented hooks (`// fork: …`).
- Fork switches for upstream features go in `src/forkFeatures.ts` and `features.json` (see *Build-time features*).
- Fork interface text goes in `src/i18nFork.ts` (English, Chinese, Japanese; other languages fall back to
  English), not in upstream's locale table in `src/constants.ts`.
- Fork styles go in the marked block at the end of `styles.css`.
