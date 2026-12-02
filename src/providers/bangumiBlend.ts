import { BANGUMI_PREFIX } from './bangumi'
import { SEARCH_BUDGET_MS, within } from '../util'
import type { ContentProvider, ContentType, NormalizedMetadata, SearchResult } from './types'

// Kana, kanji, hangul: such a query is answered best by Bangumi.
const CJK = /[぀-ヿ㐀-鿿가-힯]/

// Fork: an upstream provider with Bangumi's results added. The provider keeps
// its own id (notes keep recording the same Source), and bgm: ids go to Bangumi.
export function withBangumi(inner: ContentProvider, bangumi: ContentProvider, type: ContentType): ContentProvider {
	return {
		id: inner.id,
		contentTypes: inner.contentTypes,
		async search(query: string, asked: ContentType): Promise<SearchResult[]> {
			const [own, fromBangumi] = await Promise.all([
				inner.search(query, asked),
				within(bangumi.search(query, type), SEARCH_BUDGET_MS, [] as SearchResult[]),
			])
			return CJK.test(query) ? [...fromBangumi, ...own] : [...own, ...fromBangumi]
		},
		fetch(sourceId: string, asked: ContentType, raw?: unknown): Promise<NormalizedMetadata | null> {
			return sourceId.startsWith(BANGUMI_PREFIX) ? bangumi.fetch(sourceId, type, raw) : inner.fetch(sourceId, asked, raw)
		},
		refreshable(sourceId: string): boolean {
			return sourceId.startsWith(BANGUMI_PREFIX) || (inner.refreshable?.(sourceId) ?? true)
		},
	}
}
