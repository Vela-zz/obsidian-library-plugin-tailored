// Build-time switches for optional parts of the plugin, set in features.json.
// A switch that is off does two things when building:
// - its constant, __FEATURE_<NAME>__ (declared in src/features.d.ts), becomes
//   false, so the plugin hides the feature and never runs it (src/forkFeatures.ts);
// - its module is swapped for a stub (SWAPS below), so the feature's own code
//   (its network calls above all) is left out of main.js.
// vitest gets the same constants, so the tests see the build's switches.
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// every switch, with what it covers; features.json must set each one
export const FEATURES = {
	nft: 'NFTs: wallet imports, the NFT settings tab, its API keys and commands',
}

const SRC = fileURLToPath(new URL('../src', import.meta.url))

// With a switch off, imports of `module` (from anywhere in src) get `stub`
// instead, except the stub's own import of the real module.
const SWAPS = {
	nft: { module: 'nft', stub: 'nftOff' },
}

export function readFeatures(path = new URL('../features.json', import.meta.url)) {
	return checkFeatures(JSON.parse(readFileSync(path, 'utf8')))
}

// A typo or a missing switch stops the build instead of building something else.
// Own properties only: `in` would also accept names every object inherits (constructor, toString, __proto__).
export function checkFeatures(features) {
	if (typeof features !== 'object' || features === null || Array.isArray(features)) throw new Error('features.json must be an object, e.g. { "nft": false }')
	for (const [name, value] of Object.entries(features)) {
		if (!Object.hasOwn(FEATURES, name)) throw new Error(`features.json: unknown feature "${name}"; known: ${Object.keys(FEATURES).join(', ')}`)
		if (typeof value !== 'boolean') throw new Error(`features.json: "${name}" must be true or false`)
	}
	for (const name of Object.keys(FEATURES)) {
		if (!Object.hasOwn(features, name)) throw new Error(`features.json: missing "${name}" (${FEATURES[name]})`)
	}
	return features
}

// esbuild/vitest `define` entries: { __FEATURE_NFT__: 'false' }
export function featureDefines(features = readFeatures()) {
	return Object.fromEntries(Object.entries(features).map(([name, on]) => [`__FEATURE_${name.toUpperCase()}__`, JSON.stringify(on)]))
}

// esbuild plugin: swaps in the stub of each feature that is off, so the
// feature's own code is left out of main.js.
export function featurePlugin(features = readFeatures()) {
	return {
		name: 'library-features',
		setup(build) {
			for (const [name, { module, stub }] of Object.entries(SWAPS)) {
				if (features[name]) continue
				const real = join(SRC, module)
				const stubFile = join(SRC, `${stub}.ts`)
				build.onResolve({ filter: new RegExp(`(^|/)${module}$`) }, (args) => {
					if (args.importer === stubFile || resolve(args.resolveDir, args.path) !== real) return undefined
					return { path: stubFile }
				})
			}
		},
	}
}
