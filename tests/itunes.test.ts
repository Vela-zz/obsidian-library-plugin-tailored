import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestUrl } from 'obsidian'
import { ITunesProvider, itunesMoreFromArtist, parseStores } from '../src/providers/itunes'

import { fixture as recorded } from './fixtures'

const fixture = (name: string): unknown => recorded(`itunes/${name}`)
const ok = (json: unknown) => ({ status: 200, headers: {}, text: JSON.stringify(json), json, arrayBuffer: new ArrayBuffer(0) })
const empty = { resultCount: 0, results: [] }

function route(table: Record<string, unknown>): void {
	vi.mocked(requestUrl).mockImplementation(async (param) => {
		const url = typeof param === 'string' ? param : param.url
		for (const [part, json] of Object.entries(table)) if (url.includes(part)) return ok(json)
		return ok(empty)
	})
}

const urls = (): URL[] => vi.mocked(requestUrl).mock.calls.map(([param]) => new URL(typeof param === 'string' ? param : param.url))

beforeEach(() => {
	vi.mocked(requestUrl).mockReset()
})

describe('parseStores', () => {
	it('keeps two-letter storefront codes, lower-cased, without repeats', () => {
		expect(parseStores('JP, tw;us,xx1,,jp')).toEqual(['jp', 'tw', 'us'])
	})

	it('falls back to the defaults when nothing usable is left', () => {
		expect(parseStores(' , ')).toEqual(['jp', 'tw', 'us'])
	})
})

describe('ITunesProvider.search', () => {
	it('asks each storefront for albums, in Japanese for the Japanese one', async () => {
		route({})
		await new ITunesProvider(() => ['jp', 'tw']).search('First Love')
		const asked = urls()
		expect(asked.map(url => url.searchParams.get('country'))).toEqual(['jp', 'tw'])
		expect(asked.every(url => url.pathname === '/search' && url.searchParams.get('entity') === 'album')).toBe(true)
		expect(asked[0]?.searchParams.get('lang')).toBe('ja_jp')
		expect(asked[1]?.searchParams.get('lang')).toBe('en_us')
	})

	it('maps albums to results with the storefront in the id', async () => {
		route({ 'country=jp': fixture('search-jp.json') })
		const results = await new ITunesProvider(() => ['jp']).search('宇多田ヒカル')
		const first = results.find(result => result.title === 'First Love (Remastered 2014)')
		expect(first).toMatchObject({
			provider: 'itunes',
			sourceId: 'itunes:jp:1440763349',
			year: 1999,
			subtitle: '宇多田ヒカル · JP',
		})
		expect(first?.cover).toContain('/600x600bb.jpg')
	})

	it('merges storefronts in order and drops an album found twice', async () => {
		route({ 'country=jp': fixture('search-jp.json'), 'country=us': fixture('search-jp.json'), 'country=tw': fixture('search-tw.json') })
		const results = await new ITunesProvider(() => ['tw', 'jp', 'us']).search('q')
		const ids = results.map(result => result.sourceId)
		expect(ids[0]?.startsWith('itunes:tw:')).toBe(true)
		expect(new Set(ids.map(id => id.split(':')[2])).size).toBe(ids.length)
		expect(ids.filter(id => id.startsWith('itunes:us:'))).toEqual([])
	})

	it('marks singles and EPs', async () => {
		route({ 'country=jp': fixture('search-jp.json') })
		const results = await new ITunesProvider(() => ['jp']).search('q')
		const single = results.find(result => result.sourceId === 'itunes:jp:6823148837')
		expect(single?.title).toBe('Intentions')
		expect(single?.badge).toBe('Single')
	})

	it('keeps the other storefronts when one fails', async () => {
		vi.mocked(requestUrl).mockImplementation(async (param) => {
			const url = typeof param === 'string' ? param : param.url
			if (url.includes('country=tw')) throw new Error('offline')
			return ok(fixture('search-jp.json'))
		})
		const results = await new ITunesProvider(() => ['tw', 'jp']).search('q')
		expect(results.length).toBe(3)
	})
})

describe('ITunesProvider.fetch', () => {
	it('fills the album with its tracks in order', async () => {
		route({ '/lookup': fixture('lookup-jp.json') })
		const meta = await new ITunesProvider().fetch('itunes:jp:1440763349')
		const asked = urls()[0]
		expect(asked?.searchParams.get('id')).toBe('1440763349')
		expect(asked?.searchParams.get('country')).toBe('jp')
		expect(asked?.searchParams.get('entity')).toBe('song')
		expect(meta?.fields).toMatchObject({
			Name: 'First Love (Remastered 2014)',
			Year: 1999,
			Creator: ['宇多田ヒカル'],
			Genre: ['J-Pop'],
			URL: 'https://music.apple.com/jp/album/first-love-remastered-2014/1440763349',
		})
		expect(meta?.fields.Cover).toContain('/1200x1200bb.jpg')
		const tracks = meta?.fields.Tracks as { title: string }[]
		expect(tracks).toHaveLength(11)
		expect(tracks[0]?.title).toBe('Automatic (Remastered 2014)')
		expect(meta?.progressTotal).toBe(11)
		expect(meta?.fields.Runtime).toBeGreaterThan(40)
	})

	it('answers null for an id it does not know', async () => {
		route({ '/lookup': empty })
		expect(await new ITunesProvider().fetch('itunes:jp:1')).toBeNull()
		expect(await new ITunesProvider().fetch('12345')).toBeNull()
		expect(await new ITunesProvider().fetch('itunes:jp:abc')).toBeNull()
	})
})

describe('itunesMoreFromArtist', () => {
	it('suggests the artist’s other albums', async () => {
		vi.mocked(requestUrl).mockImplementation(async (param) => {
			const url = new URL(typeof param === 'string' ? param : param.url)
			if (url.searchParams.get('id') === '1440763349') return ok(fixture('lookup-jp.json'))
			if (url.searchParams.get('id') === '18756224') return ok(fixture('artist-albums-jp.json'))
			return ok(empty)
		})
		const picks = await itunesMoreFromArtist('itunes:jp:1440763349')
		expect(picks.length).toBe(6)
		expect(picks.every(pick => pick.type === 'music' && pick.sourceId.startsWith('itunes:jp:'))).toBe(true)
		expect(picks.map(pick => pick.sourceId)).not.toContain('itunes:jp:1440763349')
	})
})
