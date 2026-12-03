import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestUrl } from 'obsidian'
import { recommendationsFor } from '../src/recommendations'
import { fixture } from './fixtures'
import { answer, askedUrls, ok } from './http'

const hosts = (): string[] => askedUrls().map(url => url.hostname)
const keys = { tmdb: '', rawg: '' }

beforeEach(() => {
	vi.mocked(requestUrl).mockReset()
	answer((url) => {
		if (url.searchParams.get('id') === '1440763349') return ok(fixture('itunes/lookup-jp.json'))
		if (url.searchParams.get('id') === '18756224') return ok(fixture('itunes/artist-albums-jp.json'))
		return ok({})
	})
})

describe('music recommendations', () => {
	it('suggest the artist’s other albums for an Apple Music note', async () => {
		const picks = await recommendationsFor('music', 'itunes:jp:1440763349', 'First Love', [], keys)
		expect(picks.length).toBeGreaterThan(0)
		expect(hosts().every(host => host === 'itunes.apple.com')).toBe(true)
	})

	it('still ask Deezer for a Deezer note, recorded as music or deezer', async () => {
		await recommendationsFor('music', '302127', 'Discovery', [], keys)
		await recommendationsFor('deezer', '302127', 'Discovery', [], keys)
		expect(hosts().length).toBeGreaterThan(0)
		expect(hosts().every(host => host === 'api.deezer.com')).toBe(true)
	})
})
