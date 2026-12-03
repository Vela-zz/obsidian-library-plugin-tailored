<!-- Title: a Conventional Commit, e.g. "feat(search): turn sources on and off". It becomes the squash commit on main and the line in the release notes. -->

## What and why

<!-- One or two sentences. -->

## How it was tested

<!-- Tests added or changed (written first), and anything checked by hand in Obsidian. -->

## Checklist

- [ ] Title follows Conventional Commits (`feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`; `!` for a breaking change)
- [ ] Tests cover the change and `npm test` passes
- [ ] `npm run lint` and `npm run build` pass
- [ ] No version bump (versions change only with `npm version` when releasing)
- [ ] New interface text exists at least in `en` in `src/i18nFork.ts` (others fall back to English)
