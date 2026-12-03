// @vitest-environment node
// esbuild needs node: under jsdom its typed arrays fail esbuild's own check.
import { describe, expect, it } from 'vitest'
import { builtinModules } from 'node:module'
import esbuild from 'esbuild'
import { checkFeatures, featureDefines, featurePlugin } from '../scripts/features.mjs'

// nft.ts functions that reach blockchain explorers, RPC nodes or OpenSea
const NFT_NETWORK = ['nftHoldings', 'blockscoutTokens', 'tonTokens', 'solanaTokens', 'tezosTokens', 'nearHeld', 'openseaAccountHeld', 'tokenTransfers', 'txBlock', 'contractCreator', 'openseaLinks', 'openseaContract', 'fetchNftTokenImage', 'openseaNftImage']

// main.js as the release builds it, minus identifier mangling so functions keep their names
async function bundle(nft: boolean): Promise<string> {
	const features = { nft }
	const result = await esbuild.build({
		entryPoints: ['src/main.ts'],
		bundle: true,
		write: false,
		external: ['obsidian', 'electron', '@codemirror/*', '@lezer/*', ...builtinModules],
		format: 'cjs',
		target: 'es2020',
		treeShaking: true,
		minifySyntax: true,
		charset: 'utf8',
		define: featureDefines(features),
		plugins: [featurePlugin(features)],
		logLevel: 'silent',
	})
	return result.outputFiles[0]?.text ?? ''
}

const defined = (code: string, name: string): boolean => code.includes(`function ${name}(`)

describe('features.json', () => {
	it('accepts every switch set to true or false', () => {
		expect(checkFeatures({ nft: false })).toEqual({ nft: false })
	})

	it('stops the build on a typo, a missing switch or a value that is not true or false', () => {
		expect(() => checkFeatures({ nft: false, nfts: true })).toThrow(/unknown feature "nfts"/)
		expect(() => checkFeatures({})).toThrow(/missing "nft"/)
		expect(() => checkFeatures({ nft: 'no' })).toThrow(/"nft" must be true or false/)
	})

	it('rejects names every object inherits, and a file that is not an object', () => {
		expect(() => checkFeatures(JSON.parse('{"nft": false, "constructor": true}'))).toThrow(/unknown feature "constructor"/)
		expect(() => checkFeatures(JSON.parse('{"nft": false, "toString": false}'))).toThrow(/unknown feature "toString"/)
		expect(() => checkFeatures(JSON.parse('{"nft": false, "__proto__": true}'))).toThrow(/unknown feature "__proto__"/)
		expect(() => checkFeatures(Object.create({ nft: false }))).toThrow(/missing "nft"/)
		expect(() => checkFeatures(null)).toThrow(/must be an object/)
		expect(() => checkFeatures([])).toThrow(/must be an object/)
	})

	it('becomes the constants the code reads', () => {
		expect(featureDefines({ nft: false })).toEqual({ __FEATURE_NFT__: 'false' })
	})
})

describe('the build with NFTs off', { timeout: 60000 }, () => {
	it('leaves every NFT network call out of main.js and keeps what NFT notes render with', async () => {
		const off = await bundle(false)
		expect(NFT_NETWORK.filter(name => defined(off, name))).toEqual([])
		expect(defined(off, 'looksLikeSpam')).toBe(true)
		expect(defined(off, 'explorerTokenUrl')).toBe(true)
	})

	it('has them all with NFTs on', async () => {
		const on = await bundle(true)
		expect(NFT_NETWORK.filter(name => !defined(on, name))).toEqual([])
	})
})
