import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestUrl, type RequestUrlParam } from 'obsidian'
import { OmdbProvider } from '../src/providers/omdb'
import { CollectibleProvider } from '../src/providers/collectibles'

const asked = (): string[] => vi.mocked(requestUrl).mock.calls.map(([param]) => typeof param === 'string' ? param : (param as RequestUrlParam).url)

beforeEach(() => {
	vi.mocked(requestUrl).mockReset()
	vi.mocked(requestUrl).mockResolvedValue({ status: 404, headers: {}, text: '', json: null, arrayBuffer: new ArrayBuffer(0) })
})

describe('OmdbProvider source gates', () => {
	it('asks Cinemeta, Wikidata, OMDb and IMDb when all are on', async () => {
		const provider = new OmdbProvider(() => 'key', [], () => true, () => true)
		await provider.search('Alien', 'movie')
		const urls = asked().join('\n')
		expect(urls).toContain('cinemeta')
		expect(urls).toContain('wikidata.org')
		expect(urls).toContain('omdbapi.com')
		expect(urls).toContain('media-imdb.com')
	})

	it('skips each source turned off', async () => {
		const off = new Set(['cinemeta', 'wikidata-film', 'omdb', 'imdb'])
		const provider = new OmdbProvider(() => 'key', [], () => true, (id) => !off.has(id))
		await provider.search('Alien', 'series')
		expect(asked()).toEqual([])
	})

	it('keeps the sources on by default', async () => {
		const provider = new OmdbProvider(() => '', [])
		await provider.search('Alien', 'movie')
		expect(asked().join('\n')).toContain('cinemeta')
	})
})

describe('CollectibleProvider source gates', () => {
	it('skips the card catalogues turned off', async () => {
		const off = new Set(['pokemon', 'mtg'])
		const provider = new CollectibleProvider(() => '', (id) => !off.has(id))
		await provider.search('Dark Magician')
		const urls = asked().join('\n')
		expect(urls).not.toContain('tcgdex')
		expect(urls).not.toContain('scryfall')
		expect(urls).toContain('ygoprodeck')
	})

	it('asks nothing with every catalogue off', async () => {
		const provider = new CollectibleProvider(() => 'key', () => false)
		expect(await provider.search('Pikachu')).toEqual([])
		expect(asked()).toEqual([])
	})
})
