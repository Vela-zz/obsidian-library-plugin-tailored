import { describe, expect, it, vi } from 'vitest'
import {
	SEARCH_ORDER,
	SEARCH_SOURCES,
	activeSources,
	gateSearch,
	isMediumOn,
	isSourceOn,
	normalizeSearchSettings,
	searchPlan,
	setMediumOn,
	setSourceOn,
	sourcesFor,
	sourceStatus,
	type SearchSettings,
} from '../src/searchSources'
import type { ContentProvider, ContentType, SearchResult } from '../src/providers/types'

const fresh = (): SearchSettings => ({ disabledSources: [], searchSkipMedia: [] })

describe('the source catalog', () => {
	it('has unique ids', () => {
		const ids = SEARCH_SOURCES.map(source => source.id)
		expect(new Set(ids).size).toBe(ids.length)
	})

	it('lists at least one source for every medium Search everything covers', () => {
		for (const type of SEARCH_ORDER) expect(sourcesFor(type).length, type).toBeGreaterThan(0)
	})

	it('shares the film sources between movies and series', () => {
		expect(sourcesFor('movie').map(s => s.id)).toEqual(sourcesFor('series').map(s => s.id))
	})
})

describe('turning sources on and off', () => {
	it('has every source on by default', () => {
		const settings = fresh()
		for (const source of SEARCH_SOURCES) expect(isSourceOn(settings, source.id)).toBe(true)
	})

	it('turns a source off and on again without duplicates', () => {
		const settings = fresh()
		setSourceOn(settings, 'kitsu', false)
		setSourceOn(settings, 'kitsu', false)
		expect(settings.disabledSources).toEqual(['kitsu'])
		expect(isSourceOn(settings, 'kitsu')).toBe(false)
		setSourceOn(settings, 'kitsu', true)
		expect(settings.disabledSources).toEqual([])
	})

	it('lists only the active sources of a medium', () => {
		const settings = fresh()
		setSourceOn(settings, 'kitsu', false)
		expect(activeSources(settings, 'anime').map(s => s.id)).not.toContain('kitsu')
		expect(activeSources(settings, 'anime').length).toBe(sourcesFor('anime').length - 1)
	})

	it('turns a medium out of Search everything and back', () => {
		const settings = fresh()
		setMediumOn(settings, 'series', false)
		expect(isMediumOn(settings, 'series')).toBe(false)
		setMediumOn(settings, 'series', true)
		expect(settings.searchSkipMedia).toEqual([])
	})
})

describe('searchPlan', () => {
	it('searches every medium in the fixed order by default', () => {
		expect(searchPlan(fresh())).toEqual(SEARCH_ORDER)
	})

	it('leaves out a medium turned off', () => {
		const settings = fresh()
		setMediumOn(settings, 'collectible', false)
		expect(searchPlan(settings)).not.toContain('collectible')
	})

	it('leaves out a medium whose sources are all off', () => {
		const settings = fresh()
		for (const source of sourcesFor('comic')) setSourceOn(settings, source.id, false)
		const plan = searchPlan(settings)
		expect(plan).not.toContain('comic')
		expect(plan).toContain('anime')
	})
})

describe('normalizeSearchSettings', () => {
	it('repairs missing or malformed lists', () => {
		const settings = { disabledSources: ['kitsu', 3, null], searchSkipMedia: 'movie' } as unknown as SearchSettings
		normalizeSearchSettings(settings)
		expect(settings).toEqual({ disabledSources: ['kitsu'], searchSkipMedia: [] })
	})
})

describe('gateSearch', () => {
	const result: SearchResult = { provider: 'x', sourceId: '1', title: 'T', year: null, cover: null, subtitle: null, raw: null }

	class Fake implements ContentProvider {
		readonly id = 'fake'
		readonly contentTypes: ContentType[] = ['game']
		search = vi.fn(async (_query: string, _type: ContentType) => [result])
		fetch = vi.fn(async (_id: string, _type: ContentType) => null)
		countryOf(): string {
			return 'JP'
		}
	}

	it('answers nothing and asks nobody while the source is off', async () => {
		let on = false
		const provider = new Fake()
		const original = provider.search
		const gated = gateSearch(provider, 'fake', () => on)
		expect(await gated.search('q', 'game')).toEqual([])
		expect(original).not.toHaveBeenCalled()
		on = true
		expect(await gated.search('q', 'game')).toEqual([result])
		expect(original).toHaveBeenCalledWith('q', 'game')
	})

	it('keeps fetch and the provider’s other methods', async () => {
		const provider = new Fake()
		const gated = gateSearch(provider, 'fake', () => false)
		expect(gated).toBe(provider)
		await gated.fetch('1', 'game')
		expect(provider.fetch).toHaveBeenCalled()
		expect(gated.countryOf()).toBe('JP')
	})
})

describe('sourceStatus', () => {
	const byId = (id: string) => SEARCH_SOURCES.find(source => source.id === id)!

	it('is ready for a keyless source', () => {
		expect(sourceStatus(byId('cinemeta'), { hasKey: () => false, imdbConnected: false })).toBe('ready')
	})

	it('needs a key until one of its keys is set', () => {
		expect(sourceStatus(byId('rawg'), { hasKey: () => false, imdbConnected: false })).toBe('needs-key')
		expect(sourceStatus(byId('rawg'), { hasKey: (name) => name === 'rawgApiKey', imdbConnected: false })).toBe('ready')
	})

	it('needs IMDb connected for the IMDb suggestions', () => {
		expect(sourceStatus(byId('imdb'), { hasKey: () => true, imdbConnected: false })).toBe('needs-imdb')
		expect(sourceStatus(byId('imdb'), { hasKey: () => true, imdbConnected: true })).toBe('ready')
	})
})
