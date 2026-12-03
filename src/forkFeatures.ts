// Fork: upstream features this build turns off. Their code stays, so upstream
// merges stay clean and a feature comes back by setting its flag to true;
// upstream files only call the helpers below at small `// fork:` hooks.
import { tr } from './i18n'

// NFT: no settings tab, no Etherscan or OpenSea key, no commands, no imports.
// Wallets already saved stay in the settings and NFT notes stay in the vault.
export const NFT_ENABLED = false

// the NFT tab's page id in the settings
const NFT_PAGE = 'wallets'

// command ids as main.ts registers them, without the plugin prefix
export const NFT_COMMANDS = ['nft-import', 'consolidate-nft-notes']

// the settings tabs to draw
export function withoutNftPages<P extends string>(pages: readonly P[]): P[] {
	return NFT_ENABLED ? [...pages] : pages.filter(page => page !== NFT_PAGE)
}

// the settings sections to draw: without the NFT tab and the API keys only NFTs use
export function withoutNftSettings<S extends { page: string; rows: R[] }, R extends { name?: string }>(sections: S[]): S[] {
	if (NFT_ENABLED) return sections
	const nftKeys = new Set([tr('settings.etherscan.name'), tr('settings.opensea.name')])
	return sections
		.filter(section => section.page !== NFT_PAGE)
		.map(section => ({ ...section, rows: section.rows.filter(row => !nftKeys.has(row.name ?? '')) }))
}
