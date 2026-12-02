<!-- Title: a Conventional Commit, e.g. "feat(search): turn sources on and off". It becomes the squash commit on main and the changelog line. -->

## What and why

<!-- One or two sentences. -->

## How it was tested

<!-- Tests added or changed (written first), and anything checked by hand in Obsidian. -->

## Checklist

- [ ] Title follows Conventional Commits (`feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`; `!` for a breaking change)
- [ ] Tests cover the change and `npm test` passes
- [ ] `npm run lint` and `npm run build` pass
- [ ] No manual version bump (release-please owns `package.json` / `manifest.json` versions)
- [ ] New interface text exists at least in `en` in `src/constants.ts` (others fall back to English)
