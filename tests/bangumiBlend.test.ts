import { describe, expect, it, vi } from 'vitest'
import { withBangumi } from '../src/providers/bangumiBlend'
import type { ContentProvider, ContentType, SearchResult } from '../src/providers/types'

const hit = (sourceId: string): SearchResult => ({ provider: 'p', sourceId, title: sourceId, year: null, cover: null, subtitle: null, raw: null })

function fake(id: string, results: SearchResult[]): ContentProvider & { refreshable: (id: string) => boolean } {
	return {
		id,
		contentTypes: ['anime'] as ContentType[],
		search: vi.fn(async () => results),
		fetch: vi.fn(async () => ({ fields: { Name: id }, progressTotal: null, imdbId: null })),
		refreshable: vi.fn(() => false),
	}
}

describe('withBangumi', () => {
	it('keeps the inner provider’s id, so notes keep their source', () => {
		expect(withBangumi(fake('anilist', []), fake('bangumi', []), 'anime').id).toBe('anilist')
	})

	it('lists Bangumi first for a Chinese or Japanese query, last otherwise', async () => {
		const blended = withBangumi(fake('anilist', [hit('1')]), fake('bangumi', [hit('bgm:2')]), 'anime')
		expect((await blended.search('葬送的芙莉莲', 'anime')).map(r => r.sourceId)).toEqual(['bgm:2', '1'])
		expect((await blended.search('Frieren', 'anime')).map(r => r.sourceId)).toEqual(['1', 'bgm:2'])
	})

	it('fetches a bgm: id from Bangumi and any other from the inner provider', async () => {
		const inner = fake('anilist', [])
		const blended = withBangumi(inner, fake('bangumi', []), 'anime')
		expect((await blended.fetch('bgm:2', 'anime'))?.fields.Name).toBe('bangumi')
		expect((await blended.fetch('154587', 'anime'))?.fields.Name).toBe('anilist')
		expect(blended.refreshable?.('bgm:2')).toBe(true)
		expect(blended.refreshable?.('154587')).toBe(false)
		expect(inner.refreshable).toHaveBeenCalledWith('154587')
	})
})
