import { describe, expect, it } from 'vitest'
import { NFT_COMMANDS, NFT_ENABLED, withoutNftPages, withoutNftSettings } from '../src/forkFeatures'
import { tr } from '../src/i18n'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

describe('NFT turned off', () => {
	it('follows features.json', () => {
		const features = JSON.parse(readFileSync(join(process.cwd(), 'features.json'), 'utf8')) as { nft: boolean }
		expect(NFT_ENABLED).toBe(features.nft)
	})

	it('drops the NFT settings tab', () => {
		expect(withoutNftPages(['general', 'connectors', 'wallets', 'keys'], false)).toEqual(['general', 'connectors', 'keys'])
		expect(withoutNftPages(['general', 'wallets'], true)).toEqual(['general', 'wallets'])
	})

	it('drops the NFT page sections and its API keys, keeping every other row', () => {
		const sections = [
			{ page: 'wallets', heading: 'NFT', rows: [{ name: 'Wallets' }] },
			{
				page: 'keys',
				heading: 'API keys',
				rows: [
					{ name: tr('settings.rawg.name') },
					{ name: tr('settings.etherscan.name') },
					{ name: tr('settings.opensea.name') },
					{ name: tr('settings.numista.name') },
				],
			},
			{ page: 'connectors', rows: [{ name: 'IMDb' }] },
		]
		expect(withoutNftSettings(sections, true)).toEqual(sections)
		expect(withoutNftSettings(sections, false)).toEqual([
			{ page: 'keys', heading: 'API keys', rows: [{ name: tr('settings.rawg.name') }, { name: tr('settings.numista.name') }] },
			{ page: 'connectors', rows: [{ name: 'IMDb' }] },
		])
	})

	it('names the NFT commands to remove', () => {
		expect(NFT_COMMANDS).toEqual(['nft-import', 'consolidate-nft-notes'])
	})
})
