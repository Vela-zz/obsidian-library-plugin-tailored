// Fork: what the build uses in place of ./nft when features.json turns NFTs
// off (scripts/features.mjs swaps the import). Everything nft.ts exports
// passes through, except the functions that ask blockchain explorers, RPC
// nodes and OpenSea: their own exports below take precedence over the
// re-export, so nothing in main.js reaches the real ones and the build leaves
// them out. NFT notes already in a vault still render with the helpers that
// pass through.
//
// Upstream renaming or removing one of these breaks the type check here: drop
// or rename the stub. A new network function upstream calls from outside
// nft.ts belongs here too; tests/features.test.ts lists the ones it expects
// to be left out.
import type * as nft from './nft'

export * from './nft'

// Never called while NFTs are off: main.ts returns before every path to them.
function off(): never {
	throw new Error('Library: NFTs are not part of this build')
}

export const nftHoldings: typeof nft.nftHoldings = off
export const tokenTransfers: typeof nft.tokenTransfers = off
export const txBlock: typeof nft.txBlock = off
export const contractCreator: typeof nft.contractCreator = off
export const openseaLinks: typeof nft.openseaLinks = off
export const fetchNftTokenImage: typeof nft.fetchNftTokenImage = off
