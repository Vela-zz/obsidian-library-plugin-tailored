import { describe, expect, it, vi } from 'vitest'
import { MusicAggregatorProvider } from '../src/providers/musicAggregator'
import type { ContentProvider, ContentType, SearchResult } from '../src/providers/types'

const hit = (sourceId: string): SearchResult => ({ provider: 'p', sourceId, title: sourceId, year: null, cover: null, subtitle: null, raw: null })

function fake(id: string, results: SearchResult[]): ContentProvider {
	return {
		id,
		contentTypes: ['music'] as ContentType[],
		search: vi.fn(async () => results),
		fetch: vi.fn(async () => ({ fields: { Name: id }, progressTotal: 1, imdbId: null })),
	}
}

describe('MusicAggregatorProvider', () => {
	it('lists Apple Music albums before Deezer ones', async () => {
		const music = new MusicAggregatorProvider(fake('itunes', [hit('itunes:jp:1')]), fake('deezer', [hit('302127')]))
		expect((await music.search('q')).map(result => result.sourceId)).toEqual(['itunes:jp:1', '302127'])
	})

	it('fetches an itunes: id from Apple Music and a bare number from Deezer', async () => {
		const itunes = fake('itunes', [])
		const deezer = fake('deezer', [])
		const music = new MusicAggregatorProvider(itunes, deezer)
		expect((await music.fetch('itunes:jp:1', 'music'))?.fields.Name).toBe('itunes')
		expect((await music.fetch('302127', 'music'))?.fields.Name).toBe('deezer')
	})

	it('is the music source notes record', () => {
		expect(new MusicAggregatorProvider(fake('itunes', []), fake('deezer', [])).id).toBe('music')
	})
})
