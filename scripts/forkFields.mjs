// The fields this fork owns in upstream's version files. After every upstream
// merge, clean or not, scripts/sync-upstream.sh runs
//   node scripts/forkFields.mjs
// which keeps the merge's content of each file (upstream's whole file where it
// conflicted: its dependencies, minAppVersion, description) and puts back the
// fork's own fields from before the merge: its plugin id and name, so Obsidian
// never swaps it for the community plugin, and its own version line. A clean
// merge needs this too: where the fork never changed a version line, upstream's
// bump merges without a conflict.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const keep = (paths) => (ours, theirs) => {
	const merged = structuredClone(theirs)
	for (const path of paths) {
		const value = path.reduce((obj, key) => obj?.[key], ours)
		if (value === undefined) continue
		const parent = path.slice(0, -1).reduce((obj, key) => (obj[key] ??= {}), merged)
		parent[path[path.length - 1]] = value
	}
	return merged
}

export const FORK_FIELDS = {
	'manifest.json': keep([['id'], ['name'], ['version']]),
	'package.json': keep([['version']]),
	'package-lock.json': keep([['version'], ['packages', '', 'version']]),
	// every version either side released; the fork's minAppVersion where both list one
	'versions.json': (ours, theirs) => ({ ...theirs, ...ours }),
}

// ours: the fork's file before the merge; theirs: the merge's (upstream's where it conflicted). Written in theirs' layout.
export function resolveForkFields(file, ours, theirs) {
	const merge = FORK_FIELDS[file]
	if (!merge) throw new Error(`forkFields: no fork fields for ${file}`)
	const text = JSON.stringify(merge(JSON.parse(ours), JSON.parse(theirs)), null, '\t')
	return theirs.endsWith('\n') ? `${text}\n` : text
}

// CLI, during a merge: each version file from the merge (or upstream's side where it
// conflicted) with the fork's fields from HEAD, staged.
if (import.meta.url.startsWith('file:') && process.argv[1] === fileURLToPath(import.meta.url)) {
	const git = (...args) => execFileSync('git', args, { encoding: 'utf8' })
	for (const file of Object.keys(FORK_FIELDS)) {
		const conflicted = git('ls-files', '-u', '--', file) !== ''
		if (!conflicted && !existsSync(file)) continue
		const theirs = conflicted ? git('show', `:3:${file}`) : readFileSync(file, 'utf8')
		const ours = git('show', `HEAD:${file}`)
		const merged = resolveForkFields(file, ours, theirs)
		if (conflicted || merged !== theirs) {
			writeFileSync(file, merged)
			git('add', '--', file)
			console.error(`${file}: ${conflicted ? "took upstream's file and kept" : 'put back'} this fork's own fields.`)
		}
	}
}
