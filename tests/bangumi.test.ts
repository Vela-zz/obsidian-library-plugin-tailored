import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestUrl } from 'obsidian'
import { BangumiProvider } from '../src/providers/bangumi'
import { fixture as recorded } from './fixtures'
import { answer, ok, status } from './http'

const fixture = (name: string): unknown => recorded(`bangumi/${name}`)
const prefs = { titleLanguage: 'english' as const, adultTitles: false }
const bangumi = (titleLanguage: 'english' | 'romaji' | 'native' = 'english') => new BangumiProvider(() => ({ ...prefs, titleLanguage }))

function calls(): Array<{ url: URL; method: string; body: unknown; headers: Record<string, string> }> {
	return vi.mocked(requestUrl).mock.calls.map(([param]) => {
		const request = typeof param === 'string' ? { url: param } : param
		return {
			url: new URL(request.url),
			method: request.method ?? 'GET',
			body: typeof request.body === 'string' ? JSON.parse(request.body) : null,
			headers: request.headers ?? {},
		}
	})
}

beforeEach(() => {
	vi.mocked(requestUrl).mockReset()
})

describe('BangumiProvider.search', () => {
	it('posts the keyword with the subject type of the medium and names the client', async () => {
		answer(() => ok({ data: [] }))
		await bangumi().search('葬送的芙莉莲', 'anime')
		await bangumi().search('葬送のフリーレン', 'comic')
		await bangumi().search('塞尔达传说', 'game')
		const sent = calls()
		expect(sent.map(call => call.url.pathname)).toEqual(['/v0/search/subjects', '/v0/search/subjects', '/v0/search/subjects'])
		expect(sent.every(call => call.method === 'POST')).toBe(true)
		expect(sent.map(call => (call.body as { filter: { type: number[] } }).filter.type)).toEqual([[2], [1], [4]])
		expect((sent[0]?.body as { keyword: string }).keyword).toBe('葬送的芙莉莲')
		expect(sent[0]?.headers['User-Agent']).toMatch(/obsidian-library-plugin/)
	})

	it('maps anime to results, Chinese title first', async () => {
		answer(() => ok(fixture('search-anime.json')))
		const results = await bangumi().search('葬送的芙莉莲', 'anime')
		expect(results[0]).toMatchObject({
			provider: 'bangumi',
			sourceId: 'bgm:400602',
			title: '葬送的芙莉莲',
			year: 2023,
			subtitle: '葬送のフリーレン · TV',
		})
		expect(results[0]?.cover).toContain('lain.bgm.tv')
	})

	it('uses the original title when titles are set to native', async () => {
		answer(() => ok(fixture('search-anime.json')))
		const results = await bangumi('native').search('葬送的芙莉莲', 'anime')
		expect(results[0]?.title).toBe('葬送のフリーレン')
		expect(results[0]?.subtitle).toBe('葬送的芙莉莲 · TV')
	})

	it('keeps manga series, not their single volumes', async () => {
		answer(() => ok(fixture('search-book.json')))
		const results = await bangumi().search('葬送のフリーレン', 'comic')
		expect(results.map(result => result.sourceId)).toEqual(['bgm:305429'])
	})

	it('answers nothing on an error', async () => {
		answer(() => status(500))
		expect(await bangumi().search('x', 'anime')).toEqual([])
		answer(() => {
			throw new Error('offline')
		})
		expect(await bangumi().search('x', 'anime')).toEqual([])
	})
})

describe('BangumiProvider.fetch', () => {
	it('fills an anime from its subject', async () => {
		answer(() => ok(fixture('subject-anime.json')))
		const meta = await bangumi().fetch('bgm:400602', 'anime')
		expect(calls()[0]?.url.pathname).toBe('/v0/subjects/400602')
		expect(meta?.fields).toMatchObject({
			Name: '葬送的芙莉莲',
			Year: 2023,
			Creator: ['MADHOUSE'],
			Genre: ['奇幻', '漫画改'],
			URL: 'https://bgm.tv/subject/400602',
			'Rating Bangumi': 8.5,
		})
		expect(String(meta?.fields.Description)).toContain('芙莉莲')
		expect(String(meta?.fields.Cover)).toContain('400602')
		expect(meta?.progressTotal).toBe(28)
	})

	it('credits a manga to its writer and artist', async () => {
		answer(() => ok(fixture('subject-manga.json')))
		const meta = await bangumi().fetch('bgm:305429', 'comic')
		expect(meta?.fields).toMatchObject({ Name: '葬送的芙莉莲', Year: 2020, Creator: ['山田鐘人', 'アベツカサ'] })
	})

	it('credits a game to its developer, with its genre and release date', async () => {
		answer(() => ok(fixture('subject-game.json')))
		const meta = await bangumi().fetch('bgm:284506', 'game')
		expect(meta?.fields).toMatchObject({
			Name: '塞尔达传说 王国之泪',
			Year: 2023,
			Creator: ['任天堂企画制作本部'],
			Genre: ['AAVG'],
			Released: '12.05.2023',
		})
		expect(meta?.progressTotal).toBeNull()
	})

	it('answers null for an id it does not know', async () => {
		answer(() => status(404))
		expect(await bangumi().fetch('bgm:1', 'anime')).toBeNull()
		expect(await bangumi().fetch('400602', 'anime')).toBeNull()
		expect(calls()).toHaveLength(1)
	})
})
