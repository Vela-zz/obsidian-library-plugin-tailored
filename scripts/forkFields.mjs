// The fields this fork owns in upstream's version files. When an upstream
// merge conflicts in one of them, scripts/sync-upstream.sh runs
//   node scripts/forkFields.mjs <file>...
// which takes upstream's whole file (its dependencies, minAppVersion,
// description) and puts back only the fork's fields: its plugin id and name,
// so Obsidian never swaps it for the community plugin, and its own version line.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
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

// ours: this fork's side of the conflict; theirs: upstream's. Written in upstream's layout.
export function resolveForkFields(file, ours, theirs) {
	const merge = FORK_FIELDS[file]
	if (!merge) throw new Error(`forkFields: no fork fields for ${file}`)
	const text = JSON.stringify(merge(JSON.parse(ours), JSON.parse(theirs)), null, '\t')
	return theirs.endsWith('\n') ? `${text}\n` : text
}

// CLI: resolve each conflicted file from the merge's stages and mark it resolved.
if (import.meta.url.startsWith('file:') && process.argv[1] === fileURLToPath(import.meta.url)) {
	const stage = (n, file) => execFileSync('git', ['show', `:${n}:${file}`], { encoding: 'utf8' })
	for (const file of process.argv.slice(2)) {
		writeFileSync(file, resolveForkFields(file, stage(2, file), stage(3, file)))
		execFileSync('git', ['add', '--', file])
		console.error(`Conflict in ${file}: took upstream's file and kept this fork's own fields.`)
	}
}
