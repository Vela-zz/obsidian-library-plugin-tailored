import { beforeEach, describe, expect, it, vi } from 'vitest'
import { requestUrl } from 'obsidian'
import { ProviderRegistry } from '../src/providers/registry'
import { registerProviders, type ProviderEnv } from '../src/providerSetup'
import { DEFAULT_SETTINGS } from '../src/constants'
import { SEARCH_ORDER } from '../src/searchSources'

const env: ProviderEnv = {
	apiKey: () => 'key',
	settings: () => DEFAULT_SETTINGS,
	imdbConnected: () => true,
}

beforeEach(() => {
	vi.mocked(requestUrl).mockReset()
	vi.mocked(requestUrl).mockResolvedValue({ status: 404, headers: {}, text: '', json: null, arrayBuffer: new ArrayBuffer(0) })
})

describe('registerProviders', () => {
	it('registers a provider for every medium Search everything covers', () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env)
		for (const type of SEARCH_ORDER) expect(registry.forType(type), type).not.toBeNull()
	})

	it('asks no source at all when every source is off', async () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env, () => false)
		for (const type of SEARCH_ORDER) {
			const query = type === 'certificate' ? 'https://example.com/badge' : 'query'
			expect(await registry.forType(type)?.search(query, type), type).toEqual([])
		}
		expect(requestUrl).not.toHaveBeenCalled()
	})

	it('asks only the sources turned on', async () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env, (id) => id === 'steam')
		await registry.forType('game')?.search('Hades', 'game')
		await registry.forType('anime')?.search('Frieren', 'anime')
		const urls = vi.mocked(requestUrl).mock.calls.map(([param]) => (typeof param === 'string' ? param : param.url))
		expect(urls.length).toBeGreaterThan(0)
		for (const url of urls) expect(url).toContain('steampowered.com')
	})
})

describe('registerProviders: Bangumi', () => {
	it('asks Bangumi for anime, manga and games, each behind its own switch', async () => {
		for (const [type, id] of [['anime', 'bangumi-anime'], ['comic', 'bangumi-manga'], ['game', 'bangumi-games']] as const) {
			vi.mocked(requestUrl).mockClear()
			const registry = new ProviderRegistry()
			registerProviders(registry, env, (source) => source === id)
			await registry.forType(type)?.search('葬送的芙莉莲', type)
			const hosts = vi.mocked(requestUrl).mock.calls.map(([param]) => new URL(typeof param === 'string' ? param : param.url).hostname)
			expect(hosts, type).toEqual(['api.bgm.tv'])
		}
	})

	it('keeps the sources notes record', () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env)
		expect(registry.forType('anime')?.id).toBe('anilist')
		expect(registry.forType('comic')?.id).toBe('comics')
		expect(registry.forType('game')?.id).toBe('games')
	})

	it('fetches a bgm: note from Bangumi in the full registry', async () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env)
		await registry.forType('anime')?.fetch('bgm:400602', 'anime')
		const urls = vi.mocked(requestUrl).mock.calls.map(([param]) => (typeof param === 'string' ? param : param.url))
		expect(urls).toEqual(['https://api.bgm.tv/v0/subjects/400602'])
	})
})

describe('registerProviders: music', () => {
	it('searches Apple Music on the storefronts in the settings', async () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, { ...env, settings: () => ({ ...DEFAULT_SETTINGS, itunesStores: 'hk, jp' }) }, (id) => id === 'itunes')
		await registry.forType('music')?.search('Eason', 'music')
		const urls = vi.mocked(requestUrl).mock.calls.map(([param]) => new URL(typeof param === 'string' ? param : param.url))
		expect(urls.map(url => `${url.hostname} ${url.searchParams.get('country') ?? ''}`)).toEqual(['itunes.apple.com hk', 'itunes.apple.com jp'])
	})

	it('records new music notes under the music source', () => {
		const registry = new ProviderRegistry()
		registerProviders(registry, env)
		expect(registry.forType('music')?.id).toBe('music')
	})
})
