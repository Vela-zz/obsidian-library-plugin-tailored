// Fork: upstream features this build can leave out, switched in features.json
// at build time (scripts/features.mjs). Their code stays in the source, so
// upstream merges stay clean; upstream files only check these flags at small
// `// fork:` hooks. A feature that is off is unreachable in main.js, and the
// build drops what only it used.
import { tr } from './i18n'

// NFT: no settings tab, no Etherscan or OpenSea key, no commands, no imports,
// no token lookups. Wallets already saved stay in the settings and NFT notes
// stay in the vault.
export const NFT_ENABLED: boolean = __FEATURE_NFT__

// the NFT tab's page id in the settings
const NFT_PAGE = 'wallets'

// command ids as main.ts registers them, without the plugin prefix
export const NFT_COMMANDS = ['nft-import', 'consolidate-nft-notes']

// the settings tabs to draw
export function withoutNftPages<P extends string>(pages: readonly P[], enabled = NFT_ENABLED): P[] {
	return enabled ? [...pages] : pages.filter(page => page !== NFT_PAGE)
}

// the settings sections to draw: without the NFT tab and the API keys only NFTs use
export function withoutNftSettings<S extends { page: string; rows: R[] }, R extends { name?: string }>(sections: S[], enabled = NFT_ENABLED): S[] {
	if (enabled) return sections
	const nftKeys = new Set([tr('settings.etherscan.name'), tr('settings.opensea.name')])
	return sections
		.filter(section => section.page !== NFT_PAGE)
		.map(section => ({ ...section, rows: section.rows.filter(row => !nftKeys.has(row.name ?? '')) }))
}
