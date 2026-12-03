import { describe, expect, it } from 'vitest'
import { NFT_COMMANDS, NFT_ENABLED, withoutNftPages, withoutNftSettings } from '../src/forkFeatures'
import { tr } from '../src/i18n'

describe('NFT turned off', () => {
	it('is off in this build', () => {
		expect(NFT_ENABLED).toBe(false)
	})

	it('drops the NFT settings tab', () => {
		expect(withoutNftPages(['general', 'connectors', 'wallets', 'keys'])).toEqual(['general', 'connectors', 'keys'])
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
		expect(withoutNftSettings(sections)).toEqual([
			{ page: 'keys', heading: 'API keys', rows: [{ name: tr('settings.rawg.name') }, { name: tr('settings.numista.name') }] },
			{ page: 'connectors', rows: [{ name: 'IMDb' }] },
		])
	})

	it('names the NFT commands to remove', () => {
		expect(NFT_COMMANDS).toEqual(['nft-import', 'consolidate-nft-notes'])
	})
})
