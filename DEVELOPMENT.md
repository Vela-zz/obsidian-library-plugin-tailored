# Developing this fork

This repository is a personal fork of [venvk/obsidian-library-plugin](https://github.com/venvk/obsidian-library-plugin).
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
2. **TDD**: write the failing test first, then the code that makes it pass, then refactor.
3. **Commit** with [Conventional Commits](https://www.conventionalcommits.org/):
   `type(scope): summary` in English, imperative mood. A breaking change uses `!` or a `BREAKING CHANGE:` footer.
4. **Pull request** into `main`. `main` accepts changes only through pull requests, and only after the
   `check` job (lint, test, build) passes. The PR title must also be a Conventional Commit
   (checked by the *PR title* workflow), because feature PRs are **squash-merged** and the title becomes
   the commit on `main`.

## Versioning and releases

[Semantic Versioning](https://semver.org/), driven by [release-please](https://github.com/googleapis/release-please):

- Every push to `main` updates an open release pull request with the next version
  (`feat` → minor, `fix`/`perf` → patch, `!` → major) and `CHANGELOG.md`.
- Merging that pull request tags the version (no `v` prefix: Obsidian needs the tag to equal
  `manifest.json`'s version) and creates the GitHub release; the *Release* workflow then builds the plugin
  and attaches `main.js`, `manifest.json` and `styles.css`.
- Never bump versions by hand. `versions.json` only needs a new entry when `minAppVersion` changes.
- The version line continues from upstream 2.7.5. This fork's versions will not match upstream's.

Install a release with [BRAT](https://github.com/TfTHacker/obsidian42-brat) (`Vela-zz/obsidian-library-plugin-tailored`)
or by copying the three release files into `.obsidian/plugins/library/`.

## Merging upstream

The *Upstream watch* workflow checks upstream weekly and keeps one issue labelled `upstream` listing the
commits not merged yet. To merge them:

```sh
scripts/sync-upstream.sh --push
```

It merges `upstream/main` into `chore/sync-upstream-<version>` off `origin/main`, keeps files this fork
deleted (`.github/upstream-ignore`) deleted, keeps this fork's version fields and README, and runs lint, tests and build.
Open a pull request titled `chore(upstream): merge upstream <version>` and merge it with
**Create a merge commit**, never squash: the merge commit is what lets the next sync start where this one ended.

## Private repository

Nothing here depends on being a GitHub fork: upstream is fetched by URL. The repository can leave the fork
network (*Settings → General → Danger Zone → Leave fork network*) and then be made private. Then:

- Rulesets on private repositories need GitHub Pro or above; on GitHub Free, "pull requests only" is a habit,
  not enforced.
- The release skips build attestations (they need a public repository or Enterprise Cloud).
- Actions minutes count against the private-repository allowance (a CI run takes a couple of minutes).
- BRAT installs from a private repository only with a GitHub token.

## Repository settings this workflow expects

- Actions enabled for the fork (*Actions* tab → enable workflows).
- *Settings → Actions → General → Workflow permissions*: "Allow GitHub Actions to create and approve pull
  requests" (release-please opens the release pull request).
- A ruleset on `main`: pull request required, status check `check` required, no force pushes or deletion.
  Import `.github/rulesets/main.json` under *Settings → Rules → Rulesets → New ruleset → Import a ruleset*.
  Admins may bypass it only inside a pull request (e.g. before Actions run), never with a direct push.
- Squash and merge-commit merges allowed; branches deleted after merge.

## Keeping upstream merges easy

- Put fork code in its own files (`src/searchSources.ts`, `src/providerSetup.ts`, `src/i18nFork.ts`, …) and
  keep edits to upstream files to small, commented hooks (`// fork: …`).
- Fork interface text goes in `src/i18nFork.ts` (English, Chinese, Japanese; other languages fall back to
  English), not in upstream's locale table in `src/constants.ts`.
- Fork styles go in the marked block at the end of `styles.css`.
