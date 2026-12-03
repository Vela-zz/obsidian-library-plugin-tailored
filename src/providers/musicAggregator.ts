import { ITUNES_PREFIX } from './itunes'
import { SEARCH_BUDGET_MS, within } from '../util'
import type { ContentProvider, ContentType, NormalizedMetadata, SearchResult } from './types'

// Fork: Apple Music (iTunes) first, then Deezer. Source ID says which:
// "itunes:<storefront>:<id>" = iTunes, a bare number = Deezer (older notes).
export class MusicAggregatorProvider implements ContentProvider {
	readonly id = 'music'
	readonly contentTypes: ContentType[] = ['music']

	constructor(private readonly itunes: ContentProvider, private readonly deezer: ContentProvider) {}

	async search(query: string): Promise<SearchResult[]> {
		const [fromItunes, fromDeezer] = await Promise.all([
			within(this.itunes.search(query, 'music'), SEARCH_BUDGET_MS, [] as SearchResult[]),
			within(this.deezer.search(query, 'music'), SEARCH_BUDGET_MS, [] as SearchResult[]),
		])
		return [...fromItunes, ...fromDeezer]
	}

	async fetch(sourceId: string, type: ContentType, raw?: unknown): Promise<NormalizedMetadata | null> {
		return sourceId.startsWith(ITUNES_PREFIX) ? this.itunes.fetch(sourceId, type, raw) : this.deezer.fetch(sourceId, type, raw)
	}
}
